# SurfingPoint Companion

Your personal surf tracking companion. Find the best beaches, check conditions, and connect with the surf community.

## Tech Stack

- React 18 (JavaScript)
- Vite
- Tailwind CSS + shadcn/ui components
- React Router
- Axios for API calls
- React Query for server state management

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
git clone https://github.com/yourusername/surfpoint-companion.git
cd surfpoint-companion
npm install
```

### Development

Run the dev server:

```bash
npm run dev
```

The app will be available at http://localhost:5173

### Build

```bash
npm run build
```

Production files will be in the `dist` directory.

## Project Structure

```
src/
├── components/     # Reusable UI components
├── pages/         # Route pages
├── services/      # API services
├── hooks/         # Custom React hooks
├── lib/           # Utilities
└── styles/        # Global styles
```

## Features

- 🏄 Beach discovery with detailed info
- 🌊 Real-time surf conditions
- 📊 Personal surf session tracking
- 👥 Community features
- 🔐 User authentication
- 📱 Responsive design

## API Configuration

The app expects a backend API. Configure the endpoint:

- Local: `http://localhost:5500`
- Production: Set `VITE_API_URL` environment variable

## Contributing

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT

