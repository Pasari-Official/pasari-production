package models

type BusinessRole string

const (
	RoleOwner     BusinessRole = "owner"
	RolePurchaser BusinessRole = "purchaser"
	RoleApprover  BusinessRole = "approver"
	RoleFinance   BusinessRole = "finance"
)

type Business struct {
	ID                 string `json:"id"`
	Name               string `json:"name"`
	Category           string `json:"category"`
	PICName            string `json:"picName"`
	Status             string `json:"status"`
	ApprovalThreshold  int64  `json:"approvalThreshold"`
	VATRatePct         int64  `json:"vatRatePct"`
	DefaultShippingFee int64  `json:"defaultShippingFee"`
	TempoEnabled       bool   `json:"tempoEnabled"`
}

type BusinessMember struct {
	ID         string       `json:"id"`
	BusinessID string       `json:"businessId"`
	UserID     string       `json:"userId"`
	Name       string       `json:"name"`
	Role       BusinessRole `json:"role"`
	Active     bool         `json:"active"`
}

type OrderItem struct {
	ID          string `json:"id"`
	OrderID     string `json:"orderId"`
	BusinessID  string `json:"businessId"`
	ProductID   int64  `json:"productId"`
	SKU         string `json:"sku"`
	ProductName string `json:"productName"`
	Unit        string `json:"unit"`
	UnitPrice   int64  `json:"unitPrice"`
	Qty         int64  `json:"qty"`
	LineTotal   int64  `json:"lineTotal"`
}

type Order struct {
	ID            string      `json:"id"`
	BusinessID    string      `json:"businessId"`
	BranchID      string      `json:"branchId"`
	Ref           string      `json:"ref"`
	Status        string      `json:"status"`
	CreatedBy     string      `json:"createdBy"`
	Subtotal      int64       `json:"subtotal"`
	VATAmount     int64       `json:"vatAmount"`
	ShippingFee   int64       `json:"shippingFee"`
	Total         int64       `json:"total"`
	DeliveryDate  string      `json:"deliveryDate"`
	DeliverySlot  string      `json:"deliverySlot"`
	PaymentMethod string      `json:"paymentMethod"`
	Items         []OrderItem `json:"items"`
}

type Invoice struct {
	ID            string `json:"id"`
	BusinessID    string `json:"businessId"`
	OrderID       string `json:"orderId"`
	InvoiceNumber string `json:"invoiceNumber"`
	Status        string `json:"status"`
	Total         int64  `json:"total"`
	DueDate       string `json:"dueDate"`
}
