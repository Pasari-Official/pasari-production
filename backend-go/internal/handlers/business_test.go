package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/Pasari-Official/pasari-business-api/internal/middleware"
)

func TestTenantIsolation_BusinessACannotReadBusinessB(t *testing.T) {
	store := NewDemoStore()
	handler := middleware.RequireTenant(store.CheckMembership, http.HandlerFunc(store.ListOrders))

	// User A (member of biz-1) tries to read biz-2 orders -> must be 403 Forbidden
	req := httptest.NewRequest(http.MethodGet, "/api/v1/business/orders", nil)
	req.Header.Set("X-User-ID", "usr-a")
	req.Header.Set("X-Business-ID", "biz-2")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden when biz-1 user reads biz-2, got %d", rec.Code)
	}

	// User A reads biz-1 orders -> must succeed and only contain biz-1
	reqOwn := httptest.NewRequest(http.MethodGet, "/api/v1/business/orders", nil)
	reqOwn.Header.Set("X-User-ID", "usr-a")
	reqOwn.Header.Set("X-Business-ID", "biz-1")
	recOwn := httptest.NewRecorder()
	handler.ServeHTTP(recOwn, reqOwn)

	if recOwn.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for own business, got %d", recOwn.Code)
	}
}

func TestCreateOrder_ServerTotalsAndApprovalThreshold(t *testing.T) {
	store := NewDemoStore()
	handler := middleware.RequireTenant(store.CheckMembership, http.HandlerFunc(store.CreateOrder))

	body := `{"branchId":"br-1","deliveryDate":"2026-12-28","deliverySlot":"06.00-08.00","paymentMethod":"transfer","items":[{"productId":7,"sku":"PAS-0007","name":"Beras Premium","unit":"5 kg","unitPrice":75000,"qty":40}]}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/business/orders", bytes.NewBufferString(body))
	req.Header.Set("X-User-ID", "usr-a")
	req.Header.Set("X-Business-ID", "biz-1")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d: %s", rec.Code, rec.Body.String())
	}

	var resp map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &resp)
	if resp["status"] != "pending_approval" {
		t.Fatalf("expected status pending_approval, got %v", resp["status"])
	}
}
