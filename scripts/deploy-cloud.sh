#!/bin/bash

# 康复助手 - 云平台部署脚本
# 使用前请确保已安装：Node.js, Git, Railway CLI, Vercel CLI

set -e

echo "========================================"
echo "  康复助手 - 云平台部署脚本"
echo "========================================"
echo ""

# 检查必要工具
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo "❌ 未找到 $1，请先安装"
        exit 1
    else
        echo "✅ $1 已安装"
    fi
}

echo "检查必要工具..."
check_command node
check_command npm
check_command git

# 询问是否安装 CLI 工具
if ! command -v vercel &> /dev/null; then
    echo "⚠️  未安装 Vercel CLI，是否现在安装？(y/n)"
    read -r answer
    if [[ "$answer" == "y" ]]; then
        npm install -g vercel
    fi
fi

if ! command -v railway &> /dev/null; then
    echo "⚠️  未安装 Railway CLI，是否现在安装？(y/n)"
    read -r answer
    if [[ "$answer" == "y" ]]; then
        npm install -g @railway/cli
    fi
fi

echo ""
echo "========================================"
echo "  第一步：检查 Git 仓库"
echo "========================================"

if [ ! -d ".git" ]; then
    echo "⚠️  这不是一个 Git 仓库，是否现在初始化？(y/n)"
    read -r answer
    if [[ "$answer" == "y" ]]; then
        git init
        git add .
        git commit -m "Initial commit"
    fi
fi

echo ""
echo "当前 Git 远程仓库："
git remote -v || echo "（无远程仓库）"

echo ""
echo "是否需要设置 GitHub 远程仓库？(y/n)"
read -r answer
if [[ "$answer" == "y" ]]; then
    echo "请输入 GitHub 仓库地址（如：https://github.com/username/rehab-project.git）"
    read -r repo_url
    git remote add origin "$repo_url"
    git push -u origin main
fi

echo ""
echo "========================================"
echo "  第二步：登录 Vercel"
echo "========================================"

cd apps/web

echo "是否要登录 Vercel？(y/n)"
read -r answer
if [[ "$answer" == "y" ]]; then
    vercel login
fi

echo ""
echo "是否要部署前端到 Vercel？(y/n)"
read -r answer
if [[ "$answer" == "y" ]]; then
    echo "首次部署使用 vercel，后续部署使用 vercel --prod"
    vercel --yes
fi

echo ""
echo "========================================"
echo "  第三步：登录 Railway"
echo "========================================"

cd ../api

echo "是否要登录 Railway？(y/n)"
read -r answer
if [[ "$answer" == "y" ]]; then
    railway login
fi

echo ""
echo "是否要部署后端到 Railway？(y/n)"
read -r answer
if [[ "$answer" == "y" ]]; then
    echo "开始部署..."
    railway up
fi

echo ""
echo "========================================"
echo "  第四步：配置环境变量"
echo "========================================"

echo ""
echo "⚠️  请手动配置以下环境变量："
echo ""
echo "Railway (API) 需要配置："
echo "  - DATABASE_URL (从 Railway PostgreSQL 复制)"
echo "  - JWT_SECRET (随机 32 位字符串)"
echo "  - JWT_EXPIRES_IN=7d"
echo "  - NODE_ENV=production"
echo "  - API_URL (Railway 分配的域名)"
echo "  - FRONTEND_URL (Vercel 分配的域名)"
echo "  - UPLOAD_DIR=/app/uploads"
echo "  - MAX_UPLOAD_SIZE=10485760"
echo ""
echo "Vercel (Web) 需要配置："
echo "  - VITE_API_URL (Railway API 地址)"
echo ""

echo "是否现在打开 Railway 控制台配置环境变量？(y/n)"
read -r answer
if [[ "$answer" == "y" ]]; then
    railway open
fi

echo ""
echo "是否现在打开 Vercel 控制台配置环境变量？(y/n)"
read -r answer
if [[ "$answer" == "y" ]]; then
    vercel --browser
fi

echo ""
echo "========================================"
echo "  第五步：数据库迁移"
echo "========================================"

echo "是否运行数据库迁移？(y/n)"
read -r answer
if [[ "$answer" == "y" ]]; then
    echo "请输入 DATABASE_URL："
    read -r db_url

    export DATABASE_URL="$db_url"
    npx prisma migrate deploy
    npx prisma db seed
fi

echo ""
echo "========================================"
echo "  部署完成！"
echo "========================================"
echo ""
echo "请手动测试以下功能："
echo "1. 访问 Vercel 前端地址"
echo "2. 测试用户注册/登录"
echo "3. 测试 API 调用"
echo "4. 测试文件上传"
echo ""
echo "如有问题，请查看日志："
echo "  Railway: railway logs"
echo "  Vercel:  vercel logs"
echo ""
