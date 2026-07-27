@echo off
setlocal
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  if exist "%ProgramFiles%\nodejs\npm.cmd" (
    set "PATH=%ProgramFiles%\nodejs;%PATH%"
  ) else (
    echo [ERROR] 找不到 npm，请先安装 Node.js 并确保已加入 PATH。
    pause
    exit /b 1
  )
)

if not exist "node_modules\" (
  echo [INFO] 首次运行，正在安装依赖...
  call npm install
  if errorlevel 1 (
    echo [ERROR] 依赖安装失败。
    pause
    exit /b 1
  )
)

echo.
echo 启动局域网开发服务后，手机连同一 Wi-Fi，访问终端里的 Network 地址。
echo 本机也可打开 http://localhost:5173/
echo 按 Ctrl+C 可停止服务。
echo.
call npm run dev:lan
pause
