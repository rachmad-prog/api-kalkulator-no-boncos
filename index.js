require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const app = express();
const PORT = process.env.PORT || 5000;

// ============ CORS ============
// Izinkan semua origin agar tidak perlu setting env frontend di backend
app.use(cors());

app.use(express.json());

// ============ HEALTH CHECK ============
app.get('/api', (req, res) => {
  res.json({ status: 'OK', message: 'Kalkulator Meta No Boncos API' });
});

// ============ CALCULATIONS ============
app.get('/api/calculations', async (req, res) => {
  try {
    const { type } = req.query;
    const where = type ? { type } : {};
    const history = await prisma.calculationHistory.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
    res.json(history);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

app.post('/api/calculations', async (req, res) => {
  try {
    const data = req.body;
    const newEntry = await prisma.calculationHistory.create({
      data: {
        type: data.type || 'TESTING',
        margin: Number(data.margin),
        expectedClosing: Number(data.expectedClosing),
        totalBiayaIklan: Number(data.totalBiayaIklan),
        cpr: Number(data.cpr),
        batasMaxCpr: Number(data.batasMaxCpr),
        batasAmanCpr: data.batasAmanCpr ? Number(data.batasAmanCpr) : null,
        batasBelanja: data.batasBelanja ? Number(data.batasBelanja) : null,
        omset: Number(data.omset),
        profitBersih: Number(data.profitBersih),
      }
    });
    res.json(newEntry);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to save calculation' });
  }
});

app.delete('/api/calculations/:id', async (req, res) => {
  try {
    await prisma.calculationHistory.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete' });
  }
});

// ============ DAILY REPORTS ============
app.get('/api/reports', async (req, res) => {
  try {
    const { month, productName } = req.query;
    const where = {};
    if (month) where.month = month;
    if (productName) where.productName = productName;
    const reports = await prisma.dailyReport.findMany({
      where,
      orderBy: { date: 'asc' }
    });
    res.json(reports);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

app.post('/api/reports', async (req, res) => {
  try {
    const { month, productName, margin, date, realWa, closing, potonganOngkir, biayaIklan } = req.body;
    const report = await prisma.dailyReport.create({
      data: {
        month,
        productName,
        margin: Number(margin),
        date: Number(date),
        realWa: Number(realWa),
        closing: Number(closing),
        potonganOngkir: Number(potonganOngkir || 0),
        biayaIklan: Number(biayaIklan || 0),
      }
    });
    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to save report' });
  }
});

app.put('/api/reports/:id', async (req, res) => {
  try {
    const { realWa, closing, potonganOngkir, biayaIklan } = req.body;
    const report = await prisma.dailyReport.update({
      where: { id: Number(req.params.id) },
      data: {
        realWa: Number(realWa),
        closing: Number(closing),
        potonganOngkir: Number(potonganOngkir || 0),
        biayaIklan: Number(biayaIklan || 0),
      }
    });
    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update report' });
  }
});

app.delete('/api/reports/:id', async (req, res) => {
  try {
    await prisma.dailyReport.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = app;
