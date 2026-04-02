@echo off
REM API 测试脚本 - 测试认证端点 (Windows 批处理版本)

set API_URL=http://localhost:3001
set TEST_EMAIL=test@example.com
set TEST_PASSWORD=test1234

echo ========================================
echo 康复助手 API - 认证端点测试
echo ========================================
echo.

REM 1. 测试健康检查
echo 1. 测试健康检查...
curl -s "%API_URL%/health"
echo.
echo.

REM 2. 测试用户注册
echo 2. 测试用户注册...
curl -X POST "%API_URL%/api/auth/register" ^
  -H "Content-Type: application/json" ^
  -d "{\"email\": \"%TEST_EMAIL%\", \"password\": \"%TEST_PASSWORD%\", \"name\": \"测试用户\"}"
echo.
echo.

REM 3. 测试用户登录
echo 3. 测试用户登录...
curl -X POST "%API_URL%/api/auth/login" ^
  -H "Content-Type: application/json" ^
  -d "{\"email\": \"%TEST_EMAIL%\", \"password\": \"%TEST_PASSWORD%\"}"
echo.
echo.

echo ========================================
echo 测试完成
echo ========================================
echo.
echo 提示：请使用 Postman 或类似工具保存返回的 token，然后测试受保护的端点
echo GET /api/auth/me (需要 Authorization: Bearer <token>)
echo PUT /api/auth/profile (需要 Authorization: Bearer <token>)
