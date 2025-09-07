set -e 

echo "starting full-stack development setup"

echo "generating protobuf code"
buf generate

echo "waiting for code generation to complete"
while [ ! -d "packages/shared/generated" ]; do
  sleep 1
done

echo "copying generated files to backend and frontend repositories"

[ -d packages/backend/src/generated ] || mkdir -p packages/backend/src/generated
[ -d packages/frontend/src/generated ] || mkdir -p packages/frontend/src/generated

cp -r packages/shared/generated/* packages/backend/src/generated/
cp -r packages/shared/generated/* packages/frontend/src/generated/

echo "generated files copied successfully!"

echo "starting backend and frontend services"

if command -v gnome-terminal &> /dev/null; then
  gnome-terminal --tab --title="Backend" -- bash -c "cd packages/backend && pnpm run dev; exec bash"
  gnome-terminal --tab --title="Frontend" -- bash -c "cd packages/frontend && pnpm run dev; exec bash"
elif command -v xterm &> /dev/null; then
  xterm -T "Backend" -e "cd packages/backend && pnpm run dev; bash" &
  xterm -T "Frontend" -e "cd packages/frontend && pnpm run dev; bash" &
elif command -v terminator &> /dev/null; then
  terminator -e "cd packages/backend && pnpm run dev" &
  terminator -e "cd packages/frontend && pnpm run dev" &
else
  mkdir -p packages/logs
  echo "running backend in background"
  (cd packages/backend && pnpm run dev > ../logs/backend.log 2>&1) &
  BACKEND_PID=$!
  
  echo "running frontend in background"
  (cd packages/frontend && pnpm run dev > ../logs/frontend.log 2>&1) &
  FRONTEND_PID=$!

  echo ""  
  echo "services started!"
  echo "backend PID: $BACKEND_PID (logs: packages/logs/backend.log)"
  echo "frontend PID: $FRONTEND_PID (logs: packages/logs/frontend.log)"
  echo ""
  echo "to stop services, run:"
  echo "pkill -f 'pnpm run dev'"
  echo ""
  echo "showing live logs (Ctrl+C to exit):"
  tail -f packages/logs/backend.log packages/logs/frontend.log
fi

echo "setup complete! Backend and Frontend are now running."
echo "please go ahead and open http://localhost:3000 in a web browser"