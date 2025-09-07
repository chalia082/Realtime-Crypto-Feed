# Real-time Cryptocurrency Price Streaming Application

## Overview

This is a full-stack web application that streams real-time cryptocurrency prices from TradingView. The application features a Node.js backend with ConnectRPC for gRPC communication and a Next.js frontend with real-time updates. Users can add/remove cryptocurrency tickers and see live price updates with visual animations.

![Demo](demo.gif)

*Live demonstration of the application functionality*

![System Architecture](System%20Architecture.png)

*System Architecture: Backend scrapes TradingView using Playwright, streams data via ConnectRPC to the Next.js frontend*

## Key Features

- **Real-time Price Streaming**: Live cryptocurrency prices scraped from TradingView using Playwright
- **Add/Remove Tickers**: Interactive UI to manage cryptocurrency pairs (BTCUSD, ETHUSD, etc.)
- **ConnectRPC Communication**: Efficient gRPC streaming between backend and frontend
- **Responsive Design**: Dark/light mode support with smooth animations
- **Alphabetical Sorting**: Ticker list automatically sorted alphabetically
- **Visual Feedback**: Bold animations when prices change or new tickers are added

## How It Works

1. **Backend (Node.js + Playwright)**: 
   - Scrapes live prices from TradingView using browser automation
   - Manages active ticker subscriptions
   - Streams price updates via ConnectRPC to connected clients

2. **Frontend (Next.js + React)**:
   - Provides an intuitive interface to add/remove tickers
   - Receives real-time price streams from the backend
   - Displays prices with visual animations for changes

3. **Communication**: ConnectRPC handles bidirectional streaming between frontend and backend

## Quick Start

### Prerequisites
- Node.js (v18+)
- pnpm package manager
- Git

### Installation & Setup

```bash
# Clone the repository
git clone <repository-url>
cd fullstack-coding-assessment-1--chalia082

# Install all dependencies
pnpm install --recursive

# Start the application (backend + frontend)
./run.sh
```

The script will:
1. Generate protobuf code using `buf generate`
2. Copy generated files to backend and frontend
3. Start both backend (port 8080) and frontend (port 3000) servers

### Access the Application

Open your browser and navigate to:
```
http://localhost:3000
```

### Testing

**Backend Tests (Playwright E2E):**
```bash
cd packages/backend
pnpm run test:e2e
```

**Frontend Tests (Jest):**
```bash
cd packages/frontend  
pnpm run test
```

## Project Structure

```
├── packages/
│   ├── backend/           # Node.js backend with ConnectRPC
│   ├── frontend/          # Next.js frontend application
│   └── shared/            # Shared protobuf definitions
├── run.sh                 # Setup and start script
└── System Architecture.png # Architecture diagram
```