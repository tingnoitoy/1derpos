# 🎈 1derland Cafe Frontend

ระบบ POS สำหรับคาเฟ่เด็กที่น่ารักและใช้งานง่าย

## 🎨 Features

- **🏠 Home Page** - หน้าแรกพร้อม Hero Section และ Feature Cards
- **🛍️ POS (Point of Sale)** - ระบบขายสินค้าพร้อมตะกร้าสินค้า
- **🎪 Play Area** - ติดตามและจัดการเด็กในพื้นที่เล่น
- **🍕 Menu Management** - จัดการเมนูอาหารและเครื่องดื่ม
- **📱 Responsive Design** - ใช้งานได้ทั้งมือถือและคอมพิวเตอร์

## 🛠️ Technology Stack

- **React 19.1** - UI Framework
- **TypeScript** - Type Safety
- **Material-UI v7** - Component Library
- **Tailwind CSS v4** - Utility-First CSS
- **React Router v7** - Routing
- **Vite 7** - Build Tool

## 📦 Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 🎨 Design System

### Color Palette

- **Primary Pink**: `#ff6b9d` - สีชมพูหวาน
- **Secondary Purple**: `#9d84b7` - สีม่วงอ่อน
- **Success Mint**: `#4ecdc4` - สีมิ้นท์เขียว
- **Warning Yellow**: `#ffd93d` - สีเหลืองสดใส
- **Info Blue**: `#74b9ff` - สีฟ้าอ่อน
- **Error Red**: `#ff6b6b` - สีแดงสด

### Typography

- **Font Family**: Kanit (Thai), Segoe UI, Roboto
- **Headings**: Font weights 600-700
- **Body**: Font weight 400-500

### Components

- **Cards**: Border radius 1.5rem, hover effects
- **Buttons**: Border radius 1rem, smooth transitions
- **Inputs**: Border radius 1rem, focus states
- **Dialogs**: Border radius 1.5rem, backdrop blur

## 📁 Project Structure

```
frontend/
├── public/              # Static files
├── src/
│   ├── assets/         # Images, icons
│   ├── components/     # Reusable components
│   │   ├── Navigation.tsx
│   │   └── Loading.tsx
│   ├── pages/          # Page components
│   │   ├── Home.tsx
│   │   ├── POS.tsx
│   │   ├── PlayArea.tsx
│   │   └── Menu.tsx
│   ├── theme/          # MUI theme configuration
│   │   └── theme.ts
│   ├── App.tsx         # Main app component
│   ├── main.tsx        # Entry point
│   └── index.css       # Global styles
├── index.html          # HTML template
├── package.json        # Dependencies
├── tsconfig.json       # TypeScript config
├── tailwind.config.js  # Tailwind config
└── vite.config.ts      # Vite config
```

## 🎯 Key Features

### 1. Navigation

- Responsive drawer navigation
- Mobile-friendly hamburger menu
- Active route highlighting
- Emoji icons for visual appeal

### 2. POS System

- Product grid with categories
- Search functionality
- Shopping cart with quantity controls
- Multiple payment methods (Cash, Card, QR)
- Real-time total calculation

### 3. Play Area Management

- Check-in/Check-out system
- Tracker cards with status
- Time tracking
- Active/completed views
- Color-coded trackers

### 4. Menu Management

- CRUD operations for menu items
- Category filtering
- Stock management
- Image upload support
- Price management

## 🎨 Custom CSS Classes

```css
.text-gradient          - Gradient text effect
.bg-gradient-kiddo      - Multi-color gradient background
.glass-effect           - Glassmorphism effect
.card-kiddo             - Cute card with hover effect
.btn-kiddo              - Button with animations
.animate-fadeIn         - Fade in animation
.animate-slideIn        - Slide in animation
.animate-scaleIn        - Scale in animation
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root:

```env
VITE_API_URL=http://localhost:3000
VITE_APP_NAME=1derland Cafe
```

### Theme Customization

Edit `src/theme/theme.ts` to customize:

- Colors
- Typography
- Component styles
- Shadows
- Border radius

### Tailwind Configuration

Edit `tailwind.config.js` for:

- Custom colors
- Custom utilities
- Responsive breakpoints
- Custom animations

## 📱 Responsive Breakpoints

```javascript
xs: 0px      // Extra small devices (phones)
sm: 600px    // Small devices (tablets)
md: 900px    // Medium devices (small laptops)
lg: 1200px   // Large devices (desktops)
xl: 1536px   // Extra large devices
```

## 🎭 Animations

All animations are smooth with easing functions:

- **Duration**: 0.3s - 0.5s
- **Timing**: ease-out
- **Hover effects**: translateY, scale, shadow
- **Loading**: circular progress with emoji

## 🌐 Routing

```javascript
/              - Home page
/pos           - Point of Sale
/play-area     - Play Area Management
/menu          - Menu Management
/bookings      - Bookings (Coming soon)
/inventory     - Inventory (Coming soon)
/reports       - Reports (Coming soon)
/profile       - User Profile (Coming soon)
```

## 🎨 Icons

Using Material-UI Icons:

- Restaurant, ChildCare, CreditCard
- Event, Inventory, TrendingUp
- Add, Edit, Delete, Search
- And many more...

## 🚀 Build & Deploy

### Development

```bash
npm run dev
```

Runs on http://localhost:5173

### Production Build

```bash
npm run build
```

Output: `dist/` folder

### Deploy to Vercel

```bash
vercel --prod
```

### Deploy to Netlify

```bash
netlify deploy --prod --dir=dist
```

## 📝 Best Practices

1. **Components**: Keep components small and focused
2. **State**: Use React hooks for state management
3. **Types**: Always define TypeScript interfaces
4. **Styling**: Use MUI's sx prop for inline styles
5. **Performance**: Lazy load components when needed
6. **Accessibility**: Use semantic HTML and ARIA labels

## 🐛 Troubleshooting

### Issue: Module not found

```bash
rm -rf node_modules package-lock.json
npm install
```

### Issue: Build fails

```bash
npm run lint
npm run build
```

### Issue: Styles not loading

Clear cache and rebuild:

```bash
rm -rf .vite
npm run dev
```

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Create a pull request

## 📄 License

MIT License - feel free to use for your own projects!

## 🎉 Credits

- Design: Inspired by modern kids' cafes
- Icons: Material-UI Icons
- Fonts: Google Fonts (Kanit)
- Images: Unsplash

## 📞 Support

For issues or questions:
- Create an issue on GitHub
- Email: support@1derland.cafe
- Documentation: See main README.md

---

Made with 💖 for 1derland Cafe