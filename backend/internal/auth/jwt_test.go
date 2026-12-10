package auth

import "testing"

func TestPasswordAndJWTRoundTrip(t *testing.T) {
	hash, err := HashPassword("secret123")
	if err != nil {
		t.Fatalf("hash error: %v", err)
	}
	if !VerifyPassword(hash, "secret123") {
		t.Fatal("expected password to verify")
	}
	if VerifyPassword(hash, "wrong") {
		t.Fatal("expected wrong password to fail")
	}

	mgr := NewManager("test-secret")
	token, err := mgr.GenerateToken("master-uuid-1")
	if err != nil {
		t.Fatalf("token error: %v", err)
	}
	gotID, err := mgr.ParseToken(token)
	if err != nil || gotID != "master-uuid-1" {
		t.Fatalf("expected master-uuid-1, got %q (err=%v)", gotID, err)
	}
}
