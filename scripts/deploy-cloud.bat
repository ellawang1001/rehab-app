@echo off
REM 康复助手 - 云平台部署脚本 (Windows 版本)
REM 使用前请确保已安装：Node.js, Git, Railway CLI, Vercel CLI

echo ========================================
echo   康复助手 - 云平台部署脚本 (Windows)
echo ========================================
echo.

REM 检查必要工具
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] 未找到 Node.js，请先安装
    pause
    exit /b 1
) else (
    echo [OK] Node.js 已安装
)

where git >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] 未找到 Git，请先安装
    pause
    exit /b 1
) else (
    echo [OK] Git 已安装
)

echo.
echo ========================================
echo   第一步：检查 Git 仓库
echo ========================================

if not exist ".git" (
    echo [!] 这不是一个 Git 仓库，是否现在初始化？(Y/N)
    set /p init_git=""
    if /i "%init_git%"=="Y" (
        git init
        git add .
        git commit -m "Initial commit"
    )
)

echo.
echo 当前 Git 远程仓库：
git remote -v
if %errorlevel% neq 0 (
    echo （无远程仓库）
)

echo.
echo 是否需要设置 GitHub 远程仓库？(Y/N)
set /p set_remote=""
if /i "%set_remote%"=="Y" (
    echo 请输入 GitHub 仓库地址（如：https://github.com/username/rehab-project.git）
    set /p repo_url=""
    git remote add origin "%repo_url%"
    git push -u origin main
)

echo.
echo ========================================
echo   第二步：部署前端到 Vercel
echo ========================================

cd apps\web

echo 是否要登录 Vercel？(Y/N)
set /p login_vercel=""
if /i "%login_vercel%"=="Y" (
    call vercel login
)

echo.
echo 是否要部署前端到 Vercel？(Y/N)
set /p deploy_vercel=""
if /i "%deploy_vercel%"=="Y" (
    echo 首次部署使用 vercel，后续部署使用 vercel --prod
    call vercel --yes
)

echo.
echo ========================================
echo   第三步：部署后端到 Railway
echo ========================================

cd ..\api

echo 是否要登录 Railway？(Y/N)
set /p login_railway=""
if /i "%login_railway%"=="Y" (
    call railway login
)

echo.
echo 是否要部署后端到 Railway？(Y/N)
set /p deploy_railway=""
if /i "%deploy_railway%"=="Y" (
    echo 开始部署...
    call railway up
)

echo.
echo ========================================
echo   第四步：配置环境变量
echo ========================================

echo.
echo 请手动配置以下环境变量：
echo.
echo Railway (API) 需要配置：
echo   - DATABASE_URL (从 Railway PostgreSQL 复制)
echo   - JWT_SECRET (随机 32 位字符串)
echo   - JWT_EXPIRES_IN=7d
echo   - NODE_ENV=production
echo   - API_URL (Railway 分配的域名)
echo   - FRONTEND_URL (Vercel 分配的域名)
echo   - UPLOAD_DIR=/app/uploads
echo   - MAX_UPLOAD_SIZE=10485760
echo.
echo Vercel (Web) 需要配置：
echo   - VITE_API_URL (Railway API 地址)
echo.

echo 是否现在打开 Railway 控制台？(Y/N)
set /p open_railway=""
if /i "%open_railway%"=="Y" (
    call railway open
)

echo.
echo ========================================
echo   第五步：数据库迁移
echo ========================================

echo 是否运行数据库迁移？(Y/N)
set /p run_migrate=""
if /i "%run_migrate%"=="Y" (
    echo 请输入 DATABASE_URL：
    set /p db_url=""
    set DATABASE_URL=%db_url%
    call npx prisma migrate deploy
    call npx prisma db seed
)

echo.
echo ========================================
echo   部署完成！
echo ========================================
echo.
echo 请手动测试以下功能：
echo 1. 访问 Vercel 前端地址
echo 2. 测试用户注册/登录
echo 3. 测试 API 调用
echo 4. 测试文件上传
echo.
echo 如有问题，请查看日志：
echo   Railway: railway logs
echo   Vercel:  vercel logs
echo.
pause
