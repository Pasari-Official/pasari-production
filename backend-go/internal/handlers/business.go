package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/Pasari-Official/pasari-business-api/internal/middleware"
	"github.com/Pasari-Official/pasari-business-api/internal/models"
)

type Store struct {
	mu         sync.RWMutex
	Businesses map[string]models.Business
	Members    []models.BusinessMember
	Orders     []models.Order
	Invoices   []models.Invoice
}

func NewDemoStore() *Store {
	return &Store{
		Businesses: map[string]models.Business{
			"biz-1": {
				ID:                 "biz-1",
				Name:               "Warung Nasi Nusantara",
				Category:           "Restoran",
				PICName:            "Budi Santoso",
				Status:             "approved",
				ApprovalThreshold:  2_500_000,
				VATRatePct:         11,
				DefaultShippingFee: 25_000,
				TempoEnabled:       false,
			},
			"biz-2": {
				ID:                 "biz-2",
				Name:               "Katering Berkah Jakarta",
				Category:           "Katering",
				PICName:            "Siti Rahma",
				Status:             "approved",
				ApprovalThreshold:  5_000_000,
				VATRatePct:         11,
				DefaultShippingFee: 35_000,
				TempoEnabled:       true,
			},
		},
		Members: []models.BusinessMember{
			{ID: "mem-1", BusinessID: "biz-1", UserID: "usr-a", Name: "Budi", Role: models.RoleOwner, Active: true},
			{ID: "mem-2", BusinessID: "biz-2", UserID: "usr-b", Name: "Siti", Role: models.RoleOwner, Active: true},
		},
		Orders: []models.Order{
			{ID: "ord-1", BusinessID: "biz-1", BranchID: "br-1", Ref: "B2B-2026-001", Status: "confirmed", Total: 2_078_500},
			{ID: "ord-2", BusinessID: "biz-2", BranchID: "br-2", Ref: "B2B-2026-002", Status: "confirmed", Total: 4_500_000},
		},
		Invoices: []models.Invoice{
			{ID: "inv-1", BusinessID: "biz-1", OrderID: "ord-1", InvoiceNumber: "INV/PSR/001", Status: "unpaid", Total: 2_078_500, DueDate: "2026-12-30"},
			{ID: "inv-2", BusinessID: "biz-2", OrderID: "ord-2", InvoiceNumber: "INV/PSR/002", Status: "unpaid", Total: 4_500_000, DueDate: "2026-12-31"},
		},
	}
}

func (s *Store) CheckMembership(userID, businessID string) (models.BusinessRole, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, m := range s.Members {
		if m.UserID == userID && m.BusinessID == businessID && m.Active {
			return m.Role, true
		}
	}
	return "", false
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func (s *Store) ListOrders(w http.ResponseWriter, r *http.Request) {
	bizID, _ := r.Context().Value(middleware.CtxBusinessID).(string)
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]models.Order, 0)
	for _, o := range s.Orders {
		if o.BusinessID == bizID {
			out = append(out, o)
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"orders": out})
}

type createOrderReq struct {
	BranchID      string `json:"branchId"`
	DeliveryDate  string `json:"deliveryDate"`
	DeliverySlot  string `json:"deliverySlot"`
	PaymentMethod string `json:"paymentMethod"`
	Items         []struct {
		ProductID int64  `json:"productId"`
		SKU       string `json:"sku"`
		Name      string `json:"name"`
		Unit      string `json:"unit"`
		UnitPrice int64  `json:"unitPrice"`
		Qty       int64  `json:"qty"`
	} `json:"items"`
}

func (s *Store) CreateOrder(w http.ResponseWriter, r *http.Request) {
	bizID, _ := r.Context().Value(middleware.CtxBusinessID).(string)
	role, _ := r.Context().Value(middleware.CtxRole).(models.BusinessRole)
	if role != models.RoleOwner && role != models.RolePurchaser {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "Peran tidak memiliki izin membuat pesanan"})
		return
	}

	var req createOrderReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || len(req.Items) == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Payload pesanan tidak valid"})
		return
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	biz, ok := s.Businesses[bizID]
	if !ok {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "Usaha tidak ditemukan"})
		return
	}

	var subtotal int64
	items := make([]models.OrderItem, 0, len(req.Items))
	orderID := fmt.Sprintf("ord-%d", time.Now().UnixNano())
	for idx, it := range req.Items {
		if it.Qty <= 0 || it.UnitPrice <= 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Qty dan harga harus positif"})
			return
		}
		lineTotal := it.UnitPrice * it.Qty
		subtotal += lineTotal
		items = append(items, models.OrderItem{
			ID:          fmt.Sprintf("oi-%d-%d", time.Now().UnixNano(), idx),
			OrderID:     orderID,
			BusinessID:  bizID,
			ProductID:   it.ProductID,
			SKU:         it.SKU,
			ProductName: it.Name,
			Unit:        it.Unit,
			UnitPrice:   it.UnitPrice,
			Qty:         it.Qty,
			LineTotal:   lineTotal,
		})
	}

	vatAmount := (subtotal * biz.VATRatePct) / 100
	shippingFee := biz.DefaultShippingFee
	total := subtotal + vatAmount + shippingFee
	status := "submitted"
	if total > biz.ApprovalThreshold {
		status = "pending_approval"
	}

	order := models.Order{
		ID:            orderID,
		BusinessID:    bizID,
		BranchID:      req.BranchID,
		Ref:           fmt.Sprintf("B2B-%d", time.Now().Unix()%100000),
		Status:        status,
		CreatedBy:     biz.PICName,
		Subtotal:      subtotal,
		VATAmount:     vatAmount,
		ShippingFee:   shippingFee,
		Total:         total,
		DeliveryDate:  req.DeliveryDate,
		DeliverySlot:  req.DeliverySlot,
		PaymentMethod: req.PaymentMethod,
		Items:         items,
	}
	s.Orders = append([]models.Order{order}, s.Orders...)
	writeJSON(w, http.StatusCreated, order)
}

func (s *Store) ListInvoices(w http.ResponseWriter, r *http.Request) {
	bizID, _ := r.Context().Value(middleware.CtxBusinessID).(string)
	role, _ := r.Context().Value(middleware.CtxRole).(models.BusinessRole)
	if role != models.RoleOwner && role != models.RoleFinance {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "Hanya Owner atau Finance yang dapat mengakses invoice"})
		return
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]models.Invoice, 0)
	for _, inv := range s.Invoices {
		if inv.BusinessID == bizID {
			out = append(out, inv)
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"invoices": out})
}
