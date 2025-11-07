@echo off
echo Fixing Tailwind CSS configuration...
echo.
echo Installing compatible Tailwind CSS version...
call npm install tailwindcss@3.4.1 postcss@8.4.31 autoprefixer@10.4.16 --save
echo.
echo Done! Please restart your frontend server.
echo.
pause

