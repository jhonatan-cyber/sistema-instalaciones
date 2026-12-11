package products

import (
	"crypto/hmac"
	"crypto/md5"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

func publishProductEvents(kind, productID, catalogID, message string) {
	action := map[string]string{"create": "created", "update": "updated", "delete": "deleted"}[kind]
	metadata := map[string]any{
		"type": kind, "productId": productID, "timestamp": time.Now().UTC().Format(time.RFC3339Nano),
	}
	if catalogID != "" {
		metadata["catalogProductId"] = catalogID
	}
	if message != "" {
		metadata["message"] = message
	}
	_ = publishPusherEvent("inventory-channel", "inventory-update", metadata)
	_ = publishPusherEvent("storefront-sync-channel", "storefront-content-updated", map[string]any{
		"resource": "products", "at": time.Now().UnixMilli(), "action": action, "productId": productID,
	})
}

func publishPusherEvent(channel, event string, payload any) error {
	appID := strings.TrimSpace(os.Getenv("PUSHER_APP_ID"))
	key := strings.TrimSpace(os.Getenv("NEXT_PUBLIC_PUSHER_KEY"))
	secret := strings.TrimSpace(os.Getenv("PUSHER_SECRET"))
	if appID == "" || key == "" || secret == "" {
		return nil
	}
	cluster := strings.TrimSpace(os.Getenv("NEXT_PUBLIC_PUSHER_CLUSTER"))
	if cluster == "" {
		cluster = "us2"
	}
	data, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	body, err := json.Marshal(map[string]any{"name": event, "channels": []string{channel}, "data": string(data)})
	if err != nil {
		return err
	}
	path := "/apps/" + url.PathEscape(appID) + "/events"
	params := url.Values{}
	params.Set("auth_key", key)
	params.Set("auth_timestamp", fmt.Sprint(time.Now().Unix()))
	params.Set("auth_version", "1.0")
	bodyDigest := md5.Sum(body)
	params.Set("body_md5", hex.EncodeToString(bodyDigest[:]))
	toSign := "POST\n" + path + "\n" + params.Encode()
	signature := hmac.New(sha256.New, []byte(secret))
	_, _ = signature.Write([]byte(toSign))
	params.Set("auth_signature", hex.EncodeToString(signature.Sum(nil)))
	request, err := http.NewRequest(http.MethodPost, "https://api-"+cluster+".pusher.com"+path+"?"+params.Encode(), strings.NewReader(string(body)))
	if err != nil {
		return err
	}
	request.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 3 * time.Second}
	response, err := client.Do(request)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return fmt.Errorf("Pusher returned status %d", response.StatusCode)
	}
	return nil
}
