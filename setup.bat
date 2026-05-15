@echo off
echo ============================================
echo   Configuracao da Plataforma de Gestao
echo ============================================
echo.

echo [1/4] Instalando dependencias do backend...
cd backend
call npm install
echo.

echo [2/4] Instalando dependencias do frontend...
cd ..\frontend
call npm install
echo.

echo [3/4] Verificando arquivo .env do backend...
cd ..\backend
if not exist ".env" (
  copy ".env.example" ".env"
  echo ATENCAO: Arquivo .env criado a partir do .env.example
  echo         Edite o arquivo backend\.env com suas configuracoes antes de continuar!
  pause
) else (
  echo Arquivo .env ja existe.
)

echo.
echo [4/4] Gerando cliente Prisma...
call npx prisma generate
echo.

echo ============================================
echo   Setup concluido!
echo.
echo   Proximos passos:
echo   1. Edite backend\.env com suas credenciais MSSQL
echo   2. Execute: cd backend ^&^& npx prisma db push
echo   3. Execute: npm run seed
echo   4. Inicie o backend: npm run dev
echo   5. Em outro terminal, inicie o frontend:
echo      cd frontend ^&^& npm run dev
echo   6. Acesse: http://localhost:5173
echo.
echo   Login inicial:
echo   Email: admin@gestao.com
echo   Senha: admin123
echo ============================================
pause
