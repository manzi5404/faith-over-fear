const router = require('express').Router();
const productRepo = require('../repositories/product.repository');
const { getDiscount } = require('../utils/discount');

router.get('/:id', async (req, res, next) => {
  try {
    const product = await productRepo.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, error: 'Product not found' });
    res.json({ success: true, ...getDiscount(product) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
