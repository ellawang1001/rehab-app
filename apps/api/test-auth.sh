#!/bin/bash
# API 测试脚本 - 测试认证端点

API_URL="http://localhost:3001"
TEST_EMAIL="test@example.com"
TEST_PASSWORD="test1234"

echo "========================================"
echo "康复助手 API - 认证端点测试"
echo "========================================"
echo ""

# 1. 测试健康检查
echo "1. 测试健康检查..."
HEALTH_RESPONSE=$(curl -s "$API_URL/health")
echo "   响应：$HEALTH_RESPONSE"
echo ""

# 2. 测试用户注册
echo "2. 测试用户注册..."
REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$TEST_EMAIL\",
    \"password\": \"$TEST_PASSWORD\",
    \"name\": \"测试用户\"
  }")
echo "   响应：$REGISTER_RESPONSE"
echo ""

# 提取 Token（使用简单的 grep 和 sed）
TOKEN=$(echo "$REGISTER_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

# 3. 测试用户登录（如果注册失败，尝试登录）
if [ -z "$TOKEN" ]; then
  echo "   注册可能已存在用户，尝试登录..."
  LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"$TEST_EMAIL\",
      \"password\": \"$TEST_PASSWORD\"
    }")
  echo "   登录响应：$LOGIN_RESPONSE"
  TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
fi
echo ""

# 4. 测试获取用户信息
if [ -n "$TOKEN" ]; then
  echo "3. 测试获取用户信息..."
  ME_RESPONSE=$(curl -s "$API_URL/api/auth/me" \
    -H "Authorization: Bearer $TOKEN")
  echo "   响应：$ME_RESPONSE"
  echo ""

  # 5. 测试更新用户信息
  echo "4. 测试更新用户信息..."
  UPDATE_RESPONSE=$(curl -s -X PUT "$API_URL/api/auth/profile" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
      \"name\": \"更新后的用户\"
    }")
  echo "   响应：$UPDATE_RESPONSE"
  echo ""

  # 6. 测试登出
  echo "5. 测试登出..."
  LOGOUT_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/logout" \
    -H "Authorization: Bearer $TOKEN")
  echo "   响应：$LOGOUT_RESPONSE"
  echo ""
else
  echo "   ❌ 未能获取 Token，跳过后续测试"
  echo ""
fi

echo "========================================"
echo "测试完成"
echo "========================================"
