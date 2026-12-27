package middleware

import (
	"context"
	"net/http"

	"github.com/Pasari-Official/pasari-business-api/internal/models"
)

type ctxKey string

const (
	CtxBusinessID ctxKey = "businessId"
	CtxUserID     ctxKey = "userId"
	CtxRole       ctxKey = "role"
)

// MembershipChecker verifies whether userID is an active member of businessID.
type MembershipChecker func(userID, businessID string) (models.BusinessRole, bool)

// RequireTenant enforces that the caller belongs to the requested X-Business-ID.
// Business A is strictly blocked from reading or mutating Business B's data.
func RequireTenant(check MembershipChecker, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		userID := r.Header.Get("X-User-ID")
		businessID := r.Header.Get("X-Business-ID")
		if userID == "" || businessID == "" {
			http.Error(w, `{"error":"X-User-ID dan X-Business-ID wajib diisi"}`, http.StatusUnauthorized)
			return
		}
		role, ok := check(userID, businessID)
		if !ok {
			http.Error(w, `{"error":"Akses ditolak: Anda bukan anggota usaha ini"}`, http.StatusForbidden)
			return
		}
		ctx := context.WithValue(r.Context(), CtxBusinessID, businessID)
		ctx = context.WithValue(ctx, CtxUserID, userID)
		ctx = context.WithValue(ctx, CtxRole, role)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}
