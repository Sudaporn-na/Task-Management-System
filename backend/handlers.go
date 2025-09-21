package main

import (
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

// ---------------- AUTH HANDLERS ----------------

// Register user
func Register(c *gin.Context) {
	var in struct {
		Username string `json:"username"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	if err := c.ShouldBindJSON(&in); err != nil || len(in.Password) < 6 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	// hash password
	hash, _ := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	u := User{Username: in.Username, Email: in.Email, PasswordHash: string(hash)}

	if err := db.Create(&u).Error; err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Username or email already exists"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "User registered successfully",
		"data":    gin.H{"id": u.ID, "username": u.Username, "email": u.Email},
	})
}

// Login
func Login(c *gin.Context) {
	var in struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	var u User
	if err := db.Where("email = ?", in.Email).First(&u).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid email or password"})
		return
	}

	if bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(in.Password)) != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid email or password"})
		return
	}

	at, _ := generateAccessToken(u)
	rt, _ := generateRefreshToken(u)

	c.JSON(http.StatusOK, gin.H{
		"accessToken":  at,
		"refreshToken": rt,
		"user": gin.H{
			"id":         u.ID,
			"username":   u.Username,
			"email":      u.Email,
			"full_name":  u.FullName,
			"bio":        u.Bio,
			"avatar_url": u.AvatarURL,
			"created_at": u.CreatedAt,
		},
	})
}

// Refresh
func Refresh(c *gin.Context) {
	var req struct {
		RefreshToken string `json:"refreshToken"`
	}
	if err := c.ShouldBindJSON(&req); err != nil || req.RefreshToken == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	var t RefreshToken
	if err := db.Where("token = ? AND is_revoked = false AND expires_at > ?", req.RefreshToken, time.Now()).
		First(&t).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired refresh token"})
		return
	}

	var u User
	db.First(&u, t.UserID)

	at, _ := generateAccessToken(u)
	c.JSON(http.StatusOK, gin.H{"accessToken": at})
}

// Logout
func Logout(c *gin.Context) {
	var req struct {
		RefreshToken string `json:"refreshToken"`
	}
	if err := c.ShouldBindJSON(&req); err != nil || req.RefreshToken == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	db.Model(&RefreshToken{}).Where("token = ?", req.RefreshToken).Update("is_revoked", true)
	c.JSON(http.StatusOK, gin.H{"message": "Logged out successfully"})
}

// ---------------- TASK HANDLERS ----------------

// createTask
func createTask(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims := c.MustGet("claims").(*Claims)

		var in struct {
			Title       string `json:"title" binding:"required"`
			Description string `json:"description"`
			Status      string `json:"status"`
			Priority    string `json:"priority"`
			DueDate     string `json:"due_date"`
		}

		if err := c.ShouldBindJSON(&in); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		task := Task{
			UserID:      claims.UserID,
			Title:       in.Title,
			Description: in.Description,
			Status:      in.Status,
			Priority:    in.Priority,
		}

		if in.DueDate != "" {
			parsedDate, err := time.Parse(time.RFC3339, in.DueDate)
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid due_date format"})
				return
			}
			task.DueDate = &parsedDate
		}

		if err := db.Create(&task).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create task"})
			return
		}

		c.JSON(http.StatusCreated, task)
	}
}

// getTasks (แก้ filter ให้มาก่อน Find)
// getTasks
func getTasks(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims := c.MustGet("claims").(*Claims)

		var tasks []Task
		query := db.Where("user_id = ?", claims.UserID)

		// ✅ filter เงื่อนไขทั้งหมด
		if status := c.Query("status"); status != "" {
			query = query.Where("status = ?", status)
		}
		if priority := c.Query("priority"); priority != "" {
			query = query.Where("priority = ?", priority)
		}
		if dueDate := c.Query("due_date"); dueDate != "" {
			query = query.Where("due_date::date = ?", dueDate)
		}
		if q := c.Query("q"); q != "" {
			like := "%" + q + "%"
			query = query.Where("title ILIKE ? OR description ILIKE ?", like, like)
		}
		if month := c.Query("month"); month != "" {
			// format: YYYY-MM
			start, err := time.Parse("2006-01", month)
			if err == nil {
				end := start.AddDate(0, 1, 0)
				query = query.Where("due_date >= ? AND due_date < ?", start, end)
			}
		}

		// ✅ Find หลังจาก filter ครบแล้ว
		if err := query.Order("due_date ASC").Find(&tasks).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve tasks"})
			return
		}

		c.JSON(http.StatusOK, tasks)
	}
}

// getTaskByID
func getTaskByID(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims := c.MustGet("claims").(*Claims)
		id := c.Param("id")

		var task Task
		if err := db.Where("id = ? AND user_id = ?", id, claims.UserID).First(&task).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve task"})
			return
		}

		c.JSON(http.StatusOK, task)
	}
}

// updateTask
func updateTask(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims := c.MustGet("claims").(*Claims)
		id := c.Param("id")

		var task Task
		if err := db.Where("id = ? AND user_id = ?", id, claims.UserID).First(&task).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve task"})
			return
		}

		var in struct {
			Title       *string `json:"title"`
			Description *string `json:"description"`
			Status      *string `json:"status"`
			Priority    *string `json:"priority"`
			DueDate     *string `json:"due_date"`
		}

		if err := c.ShouldBindJSON(&in); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		if in.Title != nil {
			task.Title = *in.Title
		}
		if in.Description != nil {
			task.Description = *in.Description
		}
		if in.Status != nil {
			task.Status = *in.Status
		}
		if in.Priority != nil {
			task.Priority = *in.Priority
		}
		if in.DueDate != nil {
			parsedDate, err := time.Parse(time.RFC3339, *in.DueDate)
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid due_date format"})
				return
			}
			task.DueDate = &parsedDate
		}

		if err := db.Save(&task).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update task"})
			return
		}

		c.JSON(http.StatusOK, task)
	}
}

// deleteTask
func deleteTask(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims := c.MustGet("claims").(*Claims)
		id := c.Param("id")

		var task Task
		if err := db.Where("id = ? AND user_id = ?", id, claims.UserID).First(&task).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete task"})
			return
		}

		if err := db.Delete(&task).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete task"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Task deleted successfully"})
	}
}

// ---------------- DASHBOARD ----------------

func getDashboardStats(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims := c.MustGet("claims").(*Claims)

		var total, completed, pending int64
		db.Model(&Task{}).Where("user_id = ?", claims.UserID).Count(&total)
		db.Model(&Task{}).Where("user_id = ? AND status = ?", claims.UserID, "completed").Count(&completed)
		db.Model(&Task{}).Where("user_id = ? AND status = ?", claims.UserID, "pending").Count(&pending)

		c.JSON(http.StatusOK, gin.H{
			"total_tasks":     total,
			"completed_tasks": completed,
			"pending_tasks":   pending,
		})
	}
}

// ---------------- PROFILE ----------------

// GET /api/profile
// GET /api/profile
func GetProfile(c *gin.Context) {
	claims := c.MustGet("claims").(*Claims)
	var user User
	if err := db.First(&user, claims.UserID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}
	c.JSON(http.StatusOK, user)
}

// PUT /api/profile (multipart/form-data)
func UpdateProfile(c *gin.Context) {
	claims := c.MustGet("claims").(*Claims)

	fullName := c.PostForm("full_name")
	bio := c.PostForm("bio")

	var avatarURL string
	file, err := c.FormFile("avatar")
	if err == nil {
		// ensure uploads folder exists
		os.MkdirAll("uploads/avatars", os.ModePerm)
		filename := filepath.Base(file.Filename)
		savePath := filepath.Join("uploads/avatars", time.Now().Format("20060102150405")+"_"+filename)

		if err := c.SaveUploadedFile(file, savePath); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload avatar"})
			return
		}
		avatarURL = "/" + savePath
	}

	updateData := map[string]interface{}{
		"full_name": fullName,
		"bio":       bio,
	}
	if avatarURL != "" {
		updateData["avatar_url"] = avatarURL
	}

	if err := db.Model(&User{}).Where("id = ?", claims.UserID).Updates(updateData).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update profile"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Profile updated successfully"})
}
