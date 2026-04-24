import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import authRoutes from './routes/auth.js';
import db from './db.js';

// Fix __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env file
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/services', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM services');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

app.get('/api/barbers', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM barbers');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch barbers' });
  }
});

app.post('/api/bookings', async (req, res) => {
  try {
    const { userId, userName, barberId, barberName, serviceId, serviceName, date, slot, price } = req.body;
    const [result] = await db.query(
      'INSERT INTO bookings (userId, userName, barberId, barberName, serviceId, serviceName, date, slot, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, userName, barberId, barberName, serviceId, serviceName, date, slot, price]
    );
    res.json({ id: result.insertId, status: 'success' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

app.get('/api/bookings/:userId', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM bookings WHERE userId = ? ORDER BY createdAt DESC', [req.params.userId]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

app.patch('/api/bookings/:id/cancel', async (req, res) => {
  try {
    await db.query('UPDATE bookings SET status = "cancelled" WHERE id = ?', [req.params.id]);
    res.json({ status: 'success' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// Database Initialization
const initDb = async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS services (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        duration INT NOT NULL,
        photoURL TEXT
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS barbers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        speciality VARCHAR(255),
        experience VARCHAR(255),
        photoURL TEXT
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId VARCHAR(255) NOT NULL,
        userName VARCHAR(255),
        barberId INT,
        barberName VARCHAR(255),
        serviceId INT,
        serviceName VARCHAR(255),
        date DATE,
        slot VARCHAR(50),
        status VARCHAR(50) DEFAULT 'pending',
        price DECIMAL(10, 2),
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const [rows] = await db.query('SELECT COUNT(*) as count FROM services');
    if (rows[0].count === 0) {
      console.log('Seeding database...');
      await db.query(`
        INSERT INTO services (name, description, price, duration, photoURL) VALUES
        ('Signature Haircut', 'Precise fading and styling tailored to your face shape.', 45.00, 45, 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&q=80&w=800'),
        ('Beard Sculpting', 'Line-up, trim, and hot towel treatment for the modern beard.', 30.00, 30, 'https://images.unsplash.com/photo-1621605815841-aa88c82b0248?auto=format&fit=crop&q=80&w=800'),
        ('Premium Headwash', 'Relaxing scalp massage and premium deep conditioning treatment.', 25.00, 20, 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=800'),
        ('Hair Coloring', 'Professional hair coloring using premium products for a stylish modern look.', 55.00, 60, 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&q=80&w=800'),
        ('Kids Haircut', 'Stylish and comfortable haircuts for kids.', 20.00, 25, 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&q=80&w=800'),
        ('Hair & Beard Combo', 'Complete grooming package including haircut and beard styling.', 60.00, 60, 'https://images.unsplash.com/photo-1593702295094-ada74bc4a149?auto=format&fit=crop&q=80&w=800'),
        ('Luxury Shave', 'Traditional hot towel shave with premium grooming products.', 35.00, 30, 'https://images.unsplash.com/photo-1503951458645-643d53efd90f?auto=format&fit=crop&q=80&w=800'),
        ('Scalp Treatment', 'Deep scalp treatment for healthy hair and relaxation.', 40.00, 35, 'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&q=80&w=800')
      `);

      await db.query(`
        INSERT INTO barbers (name, speciality, experience, photoURL) VALUES
        ('Alex', 'Fade Specialist', '8+ Years', 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&q=80&w=800'),
        ('David', 'Classic Cuts', '12+ Years', 'https://images.unsplash.com/photo-1512690196252-741d2fd36ad0?auto=format&fit=crop&q=80&w=800'),
        ('Marcus', 'Beard Styling', '6+ Years', 'https://images.unsplash.com/photo-1622286332618-f2802b9c74bc?auto=format&fit=crop&q=80&w=800')
      `);
    }
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
  }
};

// Vite Integration and Server Start
const startServer = async () => {
  await initDb();

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();
