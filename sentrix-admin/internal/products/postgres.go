package products

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type PostgresBackend struct {
	pool *pgxpool.Pool
}

func NewPostgresBackend(pool *pgxpool.Pool) *PostgresBackend {
	return &PostgresBackend{pool: pool}
}

var (
	productsDatabaseOnce sync.Once
	productsDatabasePool *pgxpool.Pool
	productsDatabaseErr  error
)

func (backend *PostgresBackend) database(ctx context.Context) (*pgxpool.Pool, error) {
	if backend.pool != nil {
		return backend.pool, nil
	}
	productsDatabaseOnce.Do(func() {
		dsn := strings.TrimSpace(os.Getenv("DATABASE_URL"))
		if dsn == "" {
			productsDatabaseErr = errors.New("DATABASE_URL is required")
			return
		}
		parsed, err := url.Parse(dsn)
		if err != nil || (parsed.Scheme != "postgres" && parsed.Scheme != "postgresql") {
			productsDatabaseErr = errors.New("DATABASE_URL must be a PostgreSQL URL")
			return
		}
		config, err := pgxpool.ParseConfig(dsn)
		if err != nil {
			productsDatabaseErr = fmt.Errorf("parse DATABASE_URL: %w", err)
			return
		}
		config.MaxConns = 8
		productsDatabasePool, productsDatabaseErr = pgxpool.NewWithConfig(context.Background(), config)
	})
	if productsDatabaseErr != nil {
		return nil, productsDatabaseErr
	}
	if err := productsDatabasePool.Ping(ctx); err != nil {
		return nil, fmt.Errorf("connect to PostgreSQL: %w", err)
	}
	return productsDatabasePool, nil
}

func (backend *PostgresBackend) Authorize(ctx context.Context, sessionID, resource, action string) (Authorization, error) {
	if sessionID == "" {
		return Authorization{Status: StatusUnauthorized}, nil
	}
	pool, err := backend.database(ctx)
	if err != nil {
		return Authorization{}, err
	}
	var userID, userStatus, roleName, roleStatus, branchID string
	var permissions []string
	var lastSeenAt time.Time
	err = pool.QueryRow(ctx, `
		SELECT u."id", u."status", COALESCE(r."name", ''), COALESCE(r."status", ''),
		       COALESCE(r."permissions", ARRAY[]::text[]), us."lastSeenAt", COALESCE(u."branchId", '')
		FROM "user_sessions" us
		JOIN "users" u ON u."id" = us."userId"
		LEFT JOIN "roles" r ON r."id" = u."roleId"
		WHERE us."sessionId" = $1 AND us."isActive" = TRUE AND us."expiresAt" > NOW()
	`, sessionID).Scan(&userID, &userStatus, &roleName, &roleStatus, &permissions, &lastSeenAt, &branchID)
	if errors.Is(err, pgx.ErrNoRows) {
		return Authorization{Status: StatusUnauthorized}, nil
	}
	if err != nil {
		return Authorization{}, err
	}
	if userStatus != "active" || roleStatus == "inactive" {
		return Authorization{Status: StatusUnauthorized}, nil
	}
	if time.Since(lastSeenAt) > 5*time.Minute {
		_, _ = pool.Exec(ctx, `UPDATE "user_sessions" SET "lastSeenAt" = NOW() WHERE "sessionId" = $1`, sessionID)
	}

	admin := isAdministrator(roleName)
	permission := resource + ":" + action
	allowed := admin
	for _, assigned := range permissions {
		if assigned == permission {
			allowed = true
			break
		}
	}
	status := StatusForbidden
	if allowed {
		status = StatusAllowed
	}
	return Authorization{
		Status: status, UserID: userID, RoleName: roleName, BranchID: branchID,
		CanViewCost: admin,
	}, nil
}

func isAdministrator(role string) bool {
	role = strings.ToLower(strings.TrimSpace(role))
	return role == "admin" || role == "administrador"
}
