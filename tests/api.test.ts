import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { GET as getProducts } from '../src/app/api/products/route';
import { GET as getProductById } from '../src/app/api/products/[id]/route';
import { GET as getCategories } from '../src/app/api/categories/route';
import { GET as getBrands } from '../src/app/api/brands/route';
import { GET as getInventory } from '../src/app/api/inventory/[productId]/route';
import { POST as postCustomer } from '../src/app/api/customers/route';
import { GET as getCustomerById } from '../src/app/api/customers/[id]/route';
import { POST as postOrder } from '../src/app/api/orders/route';
import { GET as getOrderById } from '../src/app/api/orders/[id]/route';
import { createTempDataDir, removeTempDataDir } from './test-helpers';

describe('API Route Handlers (HTTP, Validación y Protección de Datos)', () => {
  let tempDir: string;
  const previousDataDir = process.env.POWERHAUS_DATA_DIR;

  beforeEach(async () => {
    tempDir = await createTempDataDir('powerhaus-api-');
    process.env.POWERHAUS_DATA_DIR = tempDir;
  });

  afterEach(async () => {
    if (previousDataDir === undefined) {
      delete process.env.POWERHAUS_DATA_DIR;
    } else {
      process.env.POWERHAUS_DATA_DIR = previousDataDir;
    }
    await removeTempDataDir(tempDir);
  });

  it('GET /api/products, /api/products/[id], /api/categories, /api/brands y /api/inventory/[productId]', async () => {
    const resProducts = await getProducts(
      new NextRequest('http://localhost:3000/api/products?category=cocina')
    );
    assert.equal(resProducts.status, 200);
    const bodyProducts = await resProducts.json();
    assert.equal(bodyProducts.ok, true);
    assert.equal(bodyProducts.data.total, 1);
    assert.equal(bodyProducts.data.items[0].id, 'prod-coc-900');

    const resOne = await getProductById(
      new NextRequest('http://localhost:3000/api/products/prod-coc-900'),
      { params: Promise.resolve({ id: 'prod-coc-900' }) }
    );
    assert.equal(resOne.status, 200);

    const resMissing = await getProductById(
      new NextRequest('http://localhost:3000/api/products/no-existe'),
      { params: Promise.resolve({ id: 'no-existe' }) }
    );
    assert.equal(resMissing.status, 404);

    const resCats = await getCategories();
    assert.equal(resCats.status, 200);
    const bodyCats = await resCats.json();
    assert.ok(bodyCats.data.total >= 7);

    const resBrands = await getBrands();
    assert.equal(resBrands.status, 200);
    const bodyBrands = await resBrands.json();
    assert.equal(bodyBrands.data.total, 3);

    const resInv = await getInventory(
      new NextRequest('http://localhost:3000/api/inventory/prod-coc-900'),
      { params: Promise.resolve({ productId: 'prod-coc-900' }) }
    );
    assert.equal(resInv.status, 200);
    const bodyInv = await resInv.json();
    assert.equal(bodyInv.data.available, 10);
  });

  it('valida payloads malformados y protege datos privados de clientes y pedidos', async () => {
    // JSON malformado -> 400
    const badJsonRes = await postCustomer(
      new NextRequest('http://localhost:3000/api/customers', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{ broken-json',
      })
    );
    assert.equal(badJsonRes.status, 400);

    // Crear cliente válido -> 201
    const createCustRes = await postCustomer(
      new NextRequest('http://localhost:3000/api/customers', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Andrea',
          lastName: 'Silva',
          email: 'andrea@ejemplo.pe',
          phone: '999222333',
        }),
      })
    );
    assert.equal(createCustRes.status, 201);
    const custBody = await createCustRes.json();
    const customerId = custBody.data.id;

    // Protección de datos privados: GET sin email -> 401
    const unauthCust = await getCustomerById(
      new NextRequest(`http://localhost:3000/api/customers/${customerId}`),
      { params: Promise.resolve({ id: customerId }) }
    );
    assert.equal(unauthCust.status, 401);

    // GET con email distinto -> 403
    const forbiddenCust = await getCustomerById(
      new NextRequest(
        `http://localhost:3000/api/customers/${customerId}?email=otro@ejemplo.pe`
      ),
      { params: Promise.resolve({ id: customerId }) }
    );
    assert.equal(forbiddenCust.status, 403);

    // GET con email propietario -> 200
    const okCust = await getCustomerById(
      new NextRequest(
        `http://localhost:3000/api/customers/${customerId}?email=andrea@ejemplo.pe`
      ),
      { params: Promise.resolve({ id: customerId }) }
    );
    assert.equal(okCust.status, 200);

    // Crear pedido válido -> 201
    const createOrderRes = await postOrder(
      new NextRequest('http://localhost:3000/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          customerId,
          items: [{ productId: 'prod-ac-120', quantity: 1 }],
          shippingAddress: {
            recipientName: 'Andrea Silva',
            phone: '999222333',
            addressLine: 'Av. Salaverry 1200',
            district: 'Jesús María',
            city: 'Lima',
          },
        }),
      })
    );
    assert.equal(createOrderRes.status, 201);
    const orderBody = await createOrderRes.json();
    const orderId = orderBody.data.id;
    assert.equal(orderBody.data.total, 1790);

    // GET /api/orders/[id] sin verificación -> 401
    const unauthOrder = await getOrderById(
      new NextRequest(`http://localhost:3000/api/orders/${orderId}`),
      { params: Promise.resolve({ id: orderId }) }
    );
    assert.equal(unauthOrder.status, 401);

    // GET /api/orders/[id] con email propietario -> 200
    const okOrder = await getOrderById(
      new NextRequest(
        `http://localhost:3000/api/orders/${orderId}?email=andrea@ejemplo.pe`
      ),
      { params: Promise.resolve({ id: orderId }) }
    );
    assert.equal(okOrder.status, 200);
    const fetchedOrder = await okOrder.json();
    assert.equal(fetchedOrder.data.orderNumber, orderBody.data.orderNumber);
  });
});
