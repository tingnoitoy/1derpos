# 1derland POS System

A comprehensive Point of Sale (POS) and management system for kids cafes and entertainment venues.

## 📋 Table of Contents

- [Features](#features)
- [Getting Started](#getting-started)
- [Documentation](#documentation)
- [Project Structure](#project-structure)
- [Development](#development)

## 🌟 Features

- **Employee Management**: Authentication, role-based access control
- **Customer Management**: Customer profiles, kids registration, credit system
- **Order Management**: Complete order flow with payment processing
- **Menu Management**: Menu items, categories, pricing
- **Kitchen Display System**: Real-time order preparation tracking
- **Play Area Management**: Check-in/out system with package management
- **Inventory Management**: Stock tracking, recipes, waste management
- **WebSocket Integration**: Real-time updates across connected devices

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Bun package manager
- PostgreSQL database

### Installation
```bash
# Clone the repository
git clone <repository-url>

# Install dependencies
bun install

# Set up environment variables
cp .env.example .env

# Run database migrations
bun run db:setup

# Start development server
bun run dev
```

## 📚 Documentation

All documentation has been consolidated in the [docs](./docs) folder:

- **[API Guide](./docs/API_GUIDE.md)** - Complete API documentation
- **[Setup Guide](./docs/SETUP_GUIDE.md)** - Detailed setup instructions
- **[Development Guide](./docs/DEVELOPMENT.md)** - Development guidelines
- **[Contributing](./docs/CONTRIBUTING.md)** - How to contribute
- **[Changelog](./docs/CHANGELOG.md)** - Version history

## Feature Documentation

- **[Credit System](./docs/CREDIT_SYSTEM_COMPLETE_GUIDE.md)** - Credit management system
- **[Kitchen System](./docs/KITCHEN_SYSTEM_COMPLETE_GUIDE.md)** - Kitchen display system
- **[Play Area](./docs/PLAYAREA_INTEGRATION_SUMMARY.md)** - Play area management
- **[WebSockets](./docs/WEBSOCKET_COMPLETE_GUIDE.md)** - Real-time communication

## Fixes & Improvements

- **[Auth Persistence](./docs/AUTH_PERSISTENCE_FIX.md)** - Authentication persistence fixes
- **[Cart Unique ID](./docs/CART_UNIQUE_ID_FIX.md)** - Shopping cart improvements
- **[Drink Customization](./docs/DRINK_CUSTOMIZATION_FEATURE.md)** - Drink customization feature

## 🏗️ Project Structure

```
1derland/
├── src/
│   ├── modules/         # API modules (auth, orders, customers, etc.)
│   ├── services/         # Business logic layer
│   ├── middleware/        # Request middleware
│   ├── models/          # Database models
│   ├── migrations/       # Database migrations
│   └── index.ts         # Application entry point
├── frontend/             # React frontend
├── docs/               # All documentation
└── package.json         # Project dependencies
```

## 🛠️ Development

### Scripts
```bash
bun run dev          # Start development server
bun run test          # Run tests
bun run build         # Build for production
bun run db:migrate   # Run database migrations
```

### Code Style
- TypeScript for type safety
- ESLint for code quality
- Modular architecture with separation of concerns

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.