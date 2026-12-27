package main

import (
	"log"
	"net/http"
	"os"

	"github.com/Pasari-Official/pasari-business-api/internal/handlers"
	"github.com/Pasari-Official/pasari-business-api/internal/middleware"
)

func main() {
	store := handlers.NewDemoStore()
	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"ok":true,"service":"pasari-business-go"}`))
	})

	protected := http.NewServeMux()
	protected.HandleFunc("GET /api/v1/business/orders", store.ListOrders)
	protected.HandleFunc("POST /api/v1/business/orders", store.CreateOrder)
	protected.HandleFunc("GET /api/v1/business/invoices", store.ListInvoices)

	mux.Handle("/api/v1/business/", middleware.RequireTenant(store.CheckMembership, protected))

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("PASARI Business Go API listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mux))
}
