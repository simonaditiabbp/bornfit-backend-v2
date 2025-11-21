// Order controller
const pool = require('../config/database');
const helpers = require('../utils/helpers');
const responseFormatter = require('../utils/responseFormatter');
const { PRODUCT_TYPES, ORDER_STATUS } = require('../config/constants');

const orderController = {
  // Create new order (POS)
  create: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { customer_id, items, payment_method_id, discount = 0, notes = '' } = req.body;
      const staff_id = req.user.id;
      
      await client.query('BEGIN');
      
      // Get customer info
      const customer = await client.query(
        'SELECT id, name FROM users WHERE id = $1',
        [customer_id]
      );
      
      if (customer.rows.length === 0) {
        return responseFormatter.error(res, 'Customer not found', 'CUSTOMER_NOT_FOUND', 404);
      }
      
      let subtotal = 0;
      const orderItems = [];
      
      // Calculate subtotal and prepare order items
      for (const item of items) {
        const product = await client.query(
          'SELECT id, name, price, product_type, reference_id, stock_quantity FROM products WHERE id = $1',
          [item.product_id]
        );
        
        if (product.rows.length === 0) {
          await client.query('ROLLBACK');
          return responseFormatter.error(res, `Product ID ${item.product_id} not found`, 'PRODUCT_NOT_FOUND', 404);
        }
        
        const prod = product.rows[0];
        
        // Check stock for merchandise
        if (prod.product_type === PRODUCT_TYPES.MERCHANDISE && prod.stock_quantity < item.quantity) {
          await client.query('ROLLBACK');
          return responseFormatter.error(res, `Insufficient stock for ${prod.name}`, 'INSUFFICIENT_STOCK', 400);
        }
        
        const itemSubtotal = prod.price * item.quantity;
        subtotal += itemSubtotal;
        
        orderItems.push({
          product_id: prod.id,
          product: prod,
          quantity: item.quantity,
          unit_price: prod.price,
          subtotal: itemSubtotal,
        });
      }
      
      const tax = 0; // Bisa ditambahkan logic pajak
      const total = subtotal + tax - discount;
      
      // Generate order number
      const orderNumber = helpers.generateOrderNumber();
      
      // Create order
      const orderResult = await client.query(
        `INSERT INTO orders (order_number, customer_id, staff_id, subtotal, tax, discount, total, payment_method_id, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [orderNumber, customer_id, staff_id, subtotal, tax, discount, total, payment_method_id, ORDER_STATUS.PENDING, notes]
      );
      
      const order = orderResult.rows[0];
      
      // Insert order items
      for (const item of orderItems) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal, discount, total)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [order.id, item.product_id, item.quantity, item.unit_price, item.subtotal, 0, item.subtotal]
        );
        
        // Update stock for merchandise
        if (item.product.product_type === PRODUCT_TYPES.MERCHANDISE) {
          await client.query(
            'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
            [item.quantity, item.product_id]
          );
        }
      }
      
      await client.query('COMMIT');
      
      // Get complete order with items
      const completeOrder = await getOrderById(order.id, client);
      
      return responseFormatter.success(res, completeOrder, 'Order created successfully', 201);
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Process payment
  processPayment: async (req, res, next) => {
    const client = await pool.connect();
    try {
      const { id } = req.params;
      
      await client.query('BEGIN');
      
      // Get order
      const order = await client.query(
        'SELECT * FROM orders WHERE id = $1',
        [id]
      );
      
      if (order.rows.length === 0) {
        return responseFormatter.notFound(res, 'Order not found');
      }
      
      const orderData = order.rows[0];
      
      if (orderData.status === ORDER_STATUS.PAID) {
        return responseFormatter.error(res, 'Order already paid', 'ALREADY_PAID', 400);
      }
      
      // Update order status
      await client.query(
        'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
        [ORDER_STATUS.PAID, id]
      );
      
      // Get order items to process membership/packages
      const items = await client.query(
        `SELECT oi.*, p.product_type, p.reference_id 
         FROM order_items oi
         JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = $1`,
        [id]
      );
      
      // Process each item
      for (const item of items.rows) {
        if (item.product_type === PRODUCT_TYPES.MEMBERSHIP) {
          await createMembership(orderData.customer_id, item.reference_id, client);
        } else if (item.product_type === PRODUCT_TYPES.PT_PACKAGE) {
          await createPTPackage(orderData.customer_id, item.reference_id, client);
        } else if (item.product_type === PRODUCT_TYPES.CLASS_PACKAGE) {
          await createClassPackage(orderData.customer_id, item.reference_id, client);
        }
      }
      
      await client.query('COMMIT');
      
      const completeOrder = await getOrderById(id, client);
      
      return responseFormatter.success(res, completeOrder, 'Payment processed successfully');
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  },
  
  // Get all orders
  getAll: async (req, res, next) => {
    try {
      const { page = 1, pageSize = 20, status, customer_id } = req.query;
      const { limit, offset } = helpers.getPagination(page, pageSize);
      
      let query = `
        SELECT o.*, 
               u.name as customer_name,
               s.name as staff_name,
               pm.name as payment_method
        FROM orders o
        JOIN users u ON o.customer_id = u.id
        JOIN users s ON o.staff_id = s.id
        JOIN payment_methods pm ON o.payment_method_id = pm.id
        WHERE 1=1
      `;
      const params = [];
      let paramIndex = 1;
      
      if (status) {
        query += ` AND o.status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
      }
      
      if (customer_id) {
        query += ` AND o.customer_id = $${paramIndex}`;
        params.push(customer_id);
        paramIndex++;
      }
      
      query += ` ORDER BY o.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);
      
      const result = await pool.query(query, params);
      
      // Get total count
      let countQuery = 'SELECT COUNT(*) FROM orders WHERE 1=1';
      const countParams = [];
      if (status) countParams.push(status);
      if (customer_id) countParams.push(customer_id);
      
      const countResult = await pool.query(countQuery, countParams);
      const totalItems = parseInt(countResult.rows[0].count);
      
      const pagination = helpers.getPaginationMeta(page, pageSize, totalItems);
      
      return responseFormatter.successWithPagination(res, result.rows, pagination);
    } catch (error) {
      next(error);
    }
  },
  
  // Get order by ID
  getById: async (req, res, next) => {
    try {
      const { id } = req.params;
      const order = await getOrderById(id);
      
      if (!order) {
        return responseFormatter.notFound(res, 'Order not found');
      }
      
      return responseFormatter.success(res, order);
    } catch (error) {
      next(error);
    }
  },
};

// Helper functions
async function getOrderById(orderId, client = pool) {
  const order = await client.query(
    `SELECT o.*, 
            u.name as customer_name, u.email as customer_email,
            s.name as staff_name,
            pm.name as payment_method
     FROM orders o
     JOIN users u ON o.customer_id = u.id
     JOIN users s ON o.staff_id = s.id
     JOIN payment_methods pm ON o.payment_method_id = pm.id
     WHERE o.id = $1`,
    [orderId]
  );
  
  if (order.rows.length === 0) return null;
  
  const items = await client.query(
    `SELECT oi.*, p.name as product_name, p.product_type
     FROM order_items oi
     JOIN products p ON oi.product_id = p.id
     WHERE oi.order_id = $1`,
    [orderId]
  );
  
  return {
    ...order.rows[0],
    items: items.rows,
  };
}

async function createMembership(userId, planId, client) {
  const plan = await client.query(
    'SELECT * FROM membership_plans WHERE id = $1',
    [planId]
  );
  
  const planData = plan.rows[0];
  const startDate = new Date();
  const endDate = helpers.addMonths(startDate, planData.duration_months);
  
  await client.query(
    `INSERT INTO memberships (user_id, plan_id, start_date, end_date, expiry_date, freeze_days_allowed, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'active')`,
    [userId, planId, startDate, endDate, endDate, planData.freeze_days_allowed || 0]
  );
}

async function createPTPackage(userId, planId, client) {
  const plan = await client.query(
    'SELECT * FROM pt_plans WHERE id = $1',
    [planId]
  );
  
  const planData = plan.rows[0];
  const purchaseDate = new Date();
  const expiryDate = helpers.addDays(purchaseDate, planData.expiry_days);
  
  await client.query(
    `INSERT INTO pt_packages (user_id, plan_id, total_sessions, remaining_sessions, purchase_date, expiry_date, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'active')`,
    [userId, planId, planData.total_sessions, planData.total_sessions, purchaseDate, expiryDate]
  );
}

async function createClassPackage(userId, planId, client) {
  const plan = await client.query(
    'SELECT * FROM class_plans WHERE id = $1',
    [planId]
  );
  
  const planData = plan.rows[0];
  const purchaseDate = new Date();
  const expiryDate = helpers.addDays(purchaseDate, planData.expiry_days);
  
  await client.query(
    `INSERT INTO class_packages (user_id, plan_id, total_sessions, remaining_sessions, purchase_date, expiry_date, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'active')`,
    [userId, planId, planData.total_sessions, planData.total_sessions, purchaseDate, expiryDate]
  );
}

module.exports = orderController;
