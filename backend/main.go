package main

import (
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("⚠️ No .env file found, using defaults")
	}

	connectDatabase()

	r := gin.Default()
	r.RedirectTrailingSlash = false

	// เสิร์ฟไฟล์ static (uploads)
	r.Static("/uploads", "./uploads")

	// CORS
	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, GET, PUT, DELETE, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(200)
			return
		}
		c.Next()
	})

	// Auth
	auth := r.Group("/api/auth")
	{
		auth.POST("/register", Register)
		auth.POST("/login", Login)
		auth.POST("/refresh", Refresh)
		auth.POST("/logout", Logout)
	}

	// Tasks
	tasks := r.Group("/api/tasks").Use(authMiddleware())
	{
		tasks.POST("", createTask(db))
		tasks.GET("", getTasks(db))
		tasks.GET("/:id", getTaskByID(db))
		tasks.PUT("/:id", updateTask(db))
		tasks.DELETE("/:id", deleteTask(db))
	}

	// Profile
	profile := r.Group("/api/profile").Use(authMiddleware())
	{
		profile.GET("/", GetProfile)
		profile.PUT("/", UpdateProfile) // รองรับ multipart/form-data
	}

	// Dashboard
	dashboard := r.Group("/api/dashboard").Use(authMiddleware())
	{
		dashboard.GET("/stats", getDashboardStats(db))
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Println("✅ API running on :" + port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("❌ Failed to start server: %v", err)
	}
}
