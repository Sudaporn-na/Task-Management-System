package main

import (
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// generateAccessToken สร้าง JWT access token (อายุสั้น)
func generateAccessToken(user User) (string, error) {
	claims := &Claims{
		UserID:   user.ID,
		Username: user.Username,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(15 * time.Minute)), // access token อายุ 15 นาที
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(os.Getenv("JWT_SECRET")))
}

// generateRefreshToken สร้าง refresh token (อายุนานกว่า) และบันทึกลง DB
func generateRefreshToken(user User) (string, error) {
	exp := time.Now().Add(7 * 24 * time.Hour) // refresh token อายุ 7 วัน

	t := jwt.NewWithClaims(jwt.SigningMethodHS256, &jwt.RegisteredClaims{
		ExpiresAt: jwt.NewNumericDate(exp),
	})

	signed, err := t.SignedString([]byte(os.Getenv("JWT_SECRET")))
	if err != nil {
		return "", err
	}

	// เก็บ refresh token ลง DB
	rt := RefreshToken{
		UserID:    user.ID,
		Token:     signed,
		ExpiresAt: exp,
		IsRevoked: false,
	}
	db.Create(&rt)

	return signed, nil
}
