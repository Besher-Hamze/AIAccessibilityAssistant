@echo off
echo ========================================
echo  AI Accessibility Assistant - Setup
echo ========================================

cd /d "%~dp0"

echo.
echo [1/2] Backend setup...
cd backend
if not exist ".env" copy .env.example .env
call npm install
call npx prisma generate
echo.
echo Put your OPENAI_API_KEY in backend\.env, then, once PostgreSQL is ready:
echo   cd backend ^&^& npx prisma migrate dev ^&^& npm run prisma:seed
cd ..

echo.
echo [2/2] Flutter setup...
cd mobile
call flutter pub get
cd ..

echo.
echo ========================================
echo  Setup complete!
echo.
echo  Start locally:
echo    1. PostgreSQL (or docker compose up -d)
echo    2. cd backend ^&^& npm run start:dev
echo    3. cd mobile ^&^& flutter run
echo.
echo  Production: see deploy\docker-compose.yml
echo ========================================
pause
