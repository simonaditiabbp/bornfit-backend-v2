// Product controller
const pool = require('../config/database');
const helpers = require('../utils/helpers');
const responseFormatter = require('../utils/responseFormatter');

const productController = {
  // Get all product categories
  getCategories: async (req, res, next) => {
    try {
      const result = await pool.query(
        'SELECT * FROM product_categories ORDER BY name'
      );
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },

  // Get single category
  getCategoryById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'SELECT * FROM product_categories WHERE id = $1',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Category not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Create category
  createCategory: async (req, res, next) => {
    try {
      const { name, description } = req.body;
      
      const result = await pool.query(
        `INSERT INTO product_categories (name, description)
         VALUES ($1, $2)
         RETURNING *`,
        [name, description]
      );
      
      return responseFormatter.success(res, result.rows[0], 'Category created successfully', 201);
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Category with this name already exists', 'DUPLICATE_CATEGORY', 409);
      }
      next(error);
    }
  },

  // Update category
  updateCategory: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, description } = req.body;
      
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (name !== undefined) {
        updates.push(`name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
      }
      if (description !== undefined) {
        updates.push(`description = $${paramIndex}`);
        params.push(description);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATE_DATA', 400);
      }
      
      params.push(id);
      const result = await pool.query(
        `UPDATE product_categories SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        params
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Category not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Category updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Category with this name already exists', 'DUPLICATE_CATEGORY', 409);
      }
      next(error);
    }
  },

  // Delete category
  deleteCategory: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      // Check if category has products
      const productsCheck = await pool.query(
        'SELECT COUNT(*) FROM products WHERE category_id = $1',
        [id]
      );
      
      if (parseInt(productsCheck.rows[0].count) > 0) {
        return responseFormatter.error(res, 'Cannot delete category with existing products', 'CATEGORY_HAS_PRODUCTS', 400);
      }
      
      const result = await pool.query(
        'DELETE FROM product_categories WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Category not found');
      }
      
      return responseFormatter.success(res, null, 'Category deleted successfully');
    } catch (error) {
      next(error);
    }
  },

  // Get all products
  getAll: async (req, res, next) => {
    try {
      const { category_id, is_active, page = 1, pageSize = 20 } = req.query;
      const { limit, offset } = helpers.getPagination(page, pageSize);
      
      let query = `
        SELECT p.*, pc.name as category_name
        FROM products p
        LEFT JOIN product_categories pc ON p.category_id = pc.id
        WHERE 1=1
      `;
      
      const params = [];
      let paramIndex = 1;
      
      if (category_id) {
        query += ` AND p.category_id = $${paramIndex}`;
        params.push(category_id);
        paramIndex++;
      }
      
      if (is_active !== undefined) {
        query += ` AND p.is_active = $${paramIndex}`;
        params.push(is_active === 'true');
        paramIndex++;
      }
      
      query += ` ORDER BY p.name LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);
      
      const result = await pool.query(query, params);
      
      // Get total count
      let countQuery = 'SELECT COUNT(*) FROM products WHERE 1=1';
      const countParams = [];
      if (category_id) countParams.push(category_id);
      if (is_active !== undefined) countParams.push(is_active === 'true');
      
      const countResult = await pool.query(countQuery, countParams);
      const totalItems = parseInt(countResult.rows[0].count);
      
      const pagination = helpers.getPaginationMeta(page, pageSize, totalItems);
      
      return responseFormatter.successWithPagination(res, result.rows, pagination);
    } catch (error) {
      next(error);
    }
  },

  // Get product by ID
  getById: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        `SELECT p.*, pc.name as category_name
         FROM products p
         LEFT JOIN product_categories pc ON p.category_id = pc.id
         WHERE p.id = $1`,
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Product not found');
      }
      
      return responseFormatter.success(res, result.rows[0]);
    } catch (error) {
      next(error);
    }
  },

  // Create product
  create: async (req, res, next) => {
    try {
      const { 
        category_id, 
        name, 
        description, 
        price, 
        cost, 
        stock_quantity, 
        min_stock_level, 
        sku,
        image_url 
      } = req.body;
      
      const result = await pool.query(
        `INSERT INTO products (category_id, name, description, price, cost, stock_quantity, min_stock_level, sku, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [category_id, name, description, price, cost || 0, stock_quantity || 0, min_stock_level || 0, sku, image_url]
      );
      
      return responseFormatter.success(res, result.rows[0], 'Product created successfully', 201);
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Product with this SKU already exists', 'DUPLICATE_SKU', 409);
      }
      next(error);
    }
  },

  // Update product
  update: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { 
        category_id, 
        name, 
        description, 
        price, 
        cost, 
        stock_quantity, 
        min_stock_level, 
        sku,
        image_url,
        is_active 
      } = req.body;
      
      const updates = [];
      const params = [];
      let paramIndex = 1;
      
      if (category_id !== undefined) {
        updates.push(`category_id = $${paramIndex}`);
        params.push(category_id);
        paramIndex++;
      }
      if (name !== undefined) {
        updates.push(`name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
      }
      if (description !== undefined) {
        updates.push(`description = $${paramIndex}`);
        params.push(description);
        paramIndex++;
      }
      if (price !== undefined) {
        updates.push(`price = $${paramIndex}`);
        params.push(price);
        paramIndex++;
      }
      if (cost !== undefined) {
        updates.push(`cost = $${paramIndex}`);
        params.push(cost);
        paramIndex++;
      }
      if (stock_quantity !== undefined) {
        updates.push(`stock_quantity = $${paramIndex}`);
        params.push(stock_quantity);
        paramIndex++;
      }
      if (min_stock_level !== undefined) {
        updates.push(`min_stock_level = $${paramIndex}`);
        params.push(min_stock_level);
        paramIndex++;
      }
      if (sku !== undefined) {
        updates.push(`sku = $${paramIndex}`);
        params.push(sku);
        paramIndex++;
      }
      if (image_url !== undefined) {
        updates.push(`image_url = $${paramIndex}`);
        params.push(image_url);
        paramIndex++;
      }
      if (is_active !== undefined) {
        updates.push(`is_active = $${paramIndex}`);
        params.push(is_active);
        paramIndex++;
      }
      
      if (updates.length === 0) {
        return responseFormatter.error(res, 'No fields to update', 'NO_UPDATE_DATA', 400);
      }
      
      params.push(id);
      const result = await pool.query(
        `UPDATE products SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        params
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Product not found');
      }
      
      return responseFormatter.success(res, result.rows[0], 'Product updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return responseFormatter.error(res, 'Product with this SKU already exists', 'DUPLICATE_SKU', 409);
      }
      next(error);
    }
  },

  // Delete product (soft delete)
  delete: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'UPDATE products SET is_active = false WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Product not found');
      }
      
      return responseFormatter.success(res, null, 'Product deleted successfully');
    } catch (error) {
      next(error);
    }
  },

  // Update stock
  updateStock: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { quantity, operation } = req.body; // operation: 'add' or 'subtract'
      
      let query;
      if (operation === 'add') {
        query = 'UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 RETURNING *';
      } else if (operation === 'subtract') {
        query = 'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2 RETURNING *';
      } else {
        return responseFormatter.error(res, 'Invalid operation. Use "add" or "subtract"', 'INVALID_OPERATION', 400);
      }
      
      const result = await pool.query(query, [quantity, id]);
      
      if (result.rows.length === 0) {
        return responseFormatter.notFound(res, 'Product not found');
      }
      
      // Check if stock is below minimum
      const product = result.rows[0];
      if (product.stock_quantity < product.min_stock_level) {
        return responseFormatter.success(res, product, 'Stock updated. Warning: Stock below minimum level');
      }
      
      return responseFormatter.success(res, product, 'Stock updated successfully');
    } catch (error) {
      next(error);
    }
  },

  // Get low stock products
  getLowStock: async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT p.*, pc.name as category_name
         FROM products p
         LEFT JOIN product_categories pc ON p.category_id = pc.id
         WHERE p.stock_quantity <= p.min_stock_level AND p.is_active = true
         ORDER BY p.stock_quantity`
      );
      
      return responseFormatter.success(res, result.rows);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = productController;
