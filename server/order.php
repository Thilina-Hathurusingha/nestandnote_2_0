<?php
header('Content-Type: application/json');
error_log("Start Point: order.php");
require_once __DIR__ . '/config.php';

function get_main_db() {
    $config = require __DIR__ . '/config.php';
    $test_var = '../db/main.db';
    $db = new PDO("sqlite:" . $config['main_db']);
    error_log("Database path: " . $test_var);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    return $db;
}

// Helper: get DB connection
function get_db($shop = 'stationery') {
    $config = require __DIR__ . '/config.php';
    if ($shop === 'stationery') {
        $db_path = $config['stationery_db'];
    } elseif ($shop === 'diapers') {
        $db_path = $config['diapers_db'];
    } elseif ($shop === 'services') { 
        $db_path = $config['services_db'];
    }
    $db = new PDO("sqlite:$db_path");
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    return $db;
}

function load_the_item_data($item_code, $shop){

    error_log("Loading for item_code: $item_code");
    $db = get_db($shop);
    $stmt = $db->prepare("SELECT item_code, name, mrp, wp, discount_price, stock, batch_stock, batch_id FROM products WHERE item_code = ?");
    $stmt->execute([$item_code]);

    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    error_log("Item data loaded: " . json_encode($row));

    if ($row) {
        return [
            'item_code' => $row['item_code'],
            'name' => $row['name'],
            'mrp' => $row['mrp'],
            'wp' => $row['wp'],
            'discount_price' => $row['discount_price'],
            'stock' => $row['stock'],
            'batch_stock' => $row['batch_stock'],
            'batch_id' => $row['batch_id']
        ];
    } else {
        return null; // or handle item not found
    }
}

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

if ($method === 'GET' && $action === 'get_orders') {
    error_log("Fetching all orders");
    // Get all diaper orders
    $db = get_main_db();
    error_log(" Point 1 ");
    $stmt = $db->query("SELECT * FROM orders WHERE type=1 OR type=2 ORDER BY date DESC");
    error_log("Point 2");
    $orders_rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $orders_list = [];
    error_log("Fetching diaper orders");
    error_log("Total diaper orders: " . count($orders_rows));
    foreach ($orders_rows as $order) {
        $order_id = $order['order_id'];
        $user_id = isset($order['user_id']) ? $order['user_id'] : 0;
        $user_name = $user_id;
        $user_address = '';
        $user_mobile = '';
        // Fetch user info if user_id is not zero
        if ($user_id && $user_id != 0) {
            $user_stmt = $db->prepare("SELECT name, address, mobile FROM users WHERE user_id=?");
            $user_stmt->execute([$user_id]);
            $user_row = $user_stmt->fetch(PDO::FETCH_ASSOC);
            if ($user_row) {
                $user_name = $user_row['name'];
                $user_address = $user_row['address'];
                $user_mobile = $user_row['mobile'];
            }
        }
        // Fetch order items
        $items_stmt = $db->prepare("SELECT item_name, qty, shop FROM order_items WHERE order_id=? ORDER BY index_no");
        $items_stmt->execute([$order_id]);
        $items_rows = $items_stmt->fetchAll(PDO::FETCH_ASSOC);
        $items = [];
        foreach ($items_rows as $item) {
            $items[] = [
                'name' => $item['item_name'],
                'qty' => $item['qty'],
                'type' => $item['shop'] == 1 ? 'stationery' : 'diapers'
            ];
        }
        $status_map = [0 => 'Pending', 1 => 'Shipped', 2 => 'Delivered', 3 => 'Cancelled'];
        $status_str = isset($status_map[$order['status']]) ? $status_map[$order['status']] : 'Pending';
        $type_str = $order['type'] == 0 ? 'stationery' : 'diapers';
        $orders_list[] = [
            'id' => $order_id,
            'date' => $order['date'],
            'user' => $user_name,
            'user_address' => $user_address,
            'user_mobile' => $user_mobile,
            'items' => $items,
            'total' => $order['amount'],
            'address' => $user_address,
            'status' => $status_str,
            'type' => $type_str
        ];
    }
    echo json_encode($orders_list);
    exit;
}

if ($method === 'POST' && $action === 'create_order') {
    $input = json_decode(file_get_contents('php://input'), true);
    $user_id = $input['user_id'];
    $mobile = isset($input['phone']) ? $input['phone'] : '';
    $items = $input['items'];
    $amount = $input['amount'];
    $discount = $input['discount'];
    $totalItems = $input['totalItems'];
    $address = isset($input['address']) ? $input['address'] : '';
    $special_note = isset($input['special_note']) ? $input['special_note'] : '';
    $db = get_main_db();
    $now = date('Y-m-d H:i:s');
    $stmt = $db->prepare("INSERT INTO orders (date, type, item_count, amount, discount, mobile, email, user_id, status, special_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([$now, 0, $totalItems, $amount, $discount, $mobile, '', $user_id, 3, $special_note]);
    $order_id = $db->lastInsertId();
    // Save order items
    $index_no = 0;
    foreach ($items as $i) {
        $shop = ($i['shop'] === 'stationery' || $i['shop'] == 1) ? 1 : 0;
        $item_code = $i['item_code'];
        $item_name = $i['name'];
        $qty = $i['qty'];
        $item_data_load = load_the_item_data($item_code, $i['shop']);
        if (!$item_data_load) {
            echo json_encode(['success' => false, 'error' => 'Item not found: ' . $item_code]);
            exit;
        }
        error_log("2 item_data_load: " . json_encode($item_data_load));
        $wp = isset($item_data_load['wp']) ? $item_data_load['wp'] : 0;
        $mrp = isset($item_data_load['mrp']) ? $item_data_load['mrp'] : 0;
        $discount = isset($item_data_load['discount_price']) ? $item_data_load['discount_price'] : 0;
        $batch_id = isset($item_data_load['batch_id']) ? $item_data_load['batch_id'] : null;
        error_log("Inserting item: $item_code, qty: $qty, wp: $wp, mrp: $mrp, discount: $discount, batch_id: $batch_id");
        $db->prepare("INSERT INTO order_items (index_no, order_id, shop, item_code, item_name, qty, wp, mrp, discount, batch_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
            ->execute([$index_no, $order_id, $shop, $item_code, $item_name, $qty, $wp, $mrp, $discount, $batch_id]);
        $index_no++;
    }
    echo json_encode(['success' => true, 'order_id' => $order_id]);
    exit;
}

if ($method === 'GET' && $action === 'get_user_orders') {
    $user_id = isset($_GET['user_id']) ? $_GET['user_id'] : '';
    if (!$user_id) {
        http_response_code(400);
        echo json_encode(['error' => 'User ID is required']);
        exit;
    }
    $db = get_main_db();
    $stmt = $db->prepare("SELECT * FROM orders WHERE user_id=? ORDER BY date DESC");
    $stmt->execute([$user_id]);
    $orders_rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $orders_list = [];
    foreach ($orders_rows as $order) {
        $order_id = $order['order_id'];
        $items_stmt = $db->prepare("SELECT item_name, qty, shop, mrp FROM order_items WHERE order_id=? ORDER BY index_no");
        $items_stmt->execute([$order_id]);
        $items_rows = $items_stmt->fetchAll(PDO::FETCH_ASSOC);
        $items = [];
        foreach ($items_rows as $item) {
            $items[] = [
                'name' => $item['item_name'],
                'qty' => $item['qty'],
                'type' => $item['shop'] == 1 ? 'stationery' : 'diapers',
                'mrp' => $item['mrp']
            ];
        }
        $status_map = [0 => 'Pending', 1 => 'Shipped', 2 => 'Delivered', 3 => 'Cancelled'];
        $status_str = isset($status_map[$order['status']]) ? $status_map[$order['status']] : 'Pending';
        $type_str = $order['type'] == 0 ? 'stationery' : 'diapers';
        $orders_list[] = [
            'id' => $order_id,
            'date' => $order['date'],
            'items' => $items,
            'total' => $order['amount'],
            'address' => $order['mobile'] ?: $order['email'] ?: '',
            'status' => $status_str,
            'type' => $type_str
        ];
    }
    echo json_encode($orders_list);
    exit;
}

if ($method === 'PUT' && $action === 'update_order_status') {
    error_log("Updating order status");
    parse_str(file_get_contents('php://input'), $data);
    $order_id = isset($_GET['order_id']) ? $_GET['order_id'] : '';
    $status_str = isset($data['status']) ? $data['status'] : '';
    $status_map = ['Pending' => 0, 'Shipped' => 1, 'Delivered' => 2, 'Cancelled' => 3];
    $status_int = isset($status_map[$status_str]) ? $status_map[$status_str] : 0;
    $db = get_main_db();
    // Get previous status
    $stmt = $db->prepare("SELECT status FROM orders WHERE order_id=?");
    $stmt->execute([$order_id]);
    $prev = $stmt->fetch(PDO::FETCH_ASSOC);
    $prev_status = $prev ? $prev['status'] : null;
    // Update status
    $db->prepare("UPDATE orders SET status=? WHERE order_id=?")->execute([$status_int, $order_id]);
    // If changing from Pending to Shipped, reduce stock
    if ($prev_status == 0 && $status_int == 1) {
        $items_stmt = $db->prepare("SELECT item_code, qty, shop FROM order_items WHERE order_id=?");
        $items_stmt->execute([$order_id]);
        $items_rows = $items_stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($items_rows as $item) {
            $item_code = $item['item_code'];
            $qty = $item['qty'];
            $shop = $item['shop'];
            $product_db = ($shop == 1) ? $config['stationery_db'] : $config['diapers_db'];
            $pdb = new PDO("sqlite:" . $product_db);
            $pdb->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $pdb->prepare("UPDATE products SET stock = stock - ? WHERE item_code = ?")->execute([$qty, $item_code]);
        }
    }
    // Fetch updated order
    $stmt = $db->prepare("SELECT * FROM orders WHERE order_id=?");
    $stmt->execute([$order_id]);
    $order = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$order) {
        echo json_encode(['error' => 'Order not found']);
        exit;
    }
    $user_stmt = $db->prepare("SELECT name, address FROM users WHERE user_id=?");
    $user_stmt->execute([$order['user_id']]);
    $user_row = $user_stmt->fetch(PDO::FETCH_ASSOC);
    $user_name = $user_row ? $user_row['name'] : $order['user_id'];
    $user_address = $user_row ? $user_row['address'] : '';
    $items_stmt = $db->prepare("SELECT item_name, qty, shop FROM order_items WHERE order_id=? ORDER BY index_no");
    $items_stmt->execute([$order_id]);
    $items_rows = $items_stmt->fetchAll(PDO::FETCH_ASSOC);
    $items = [];
    foreach ($items_rows as $item) {
        $items[] = [
            'name' => $item['item_name'],
            'qty' => $item['qty'],
            'type' => $item['shop'] == 1 ? 'stationery' : 'diapers'
        ];
    }
    $status_map_rev = [0 => 'Pending', 1 => 'Shipped', 2 => 'Delivered', 3 => 'Cancelled'];
    $status_str = isset($status_map_rev[$order['status']]) ? $status_map_rev[$order['status']] : 'Pending';
    $type_str = $order['type'] == 0 ? 'stationery' : 'diapers';
    $updated_order = [
        'id' => $order['order_id'],
        'date' => $order['date'],
        'user' => $user_name,
        'items' => $items,
        'total' => $order['amount'],
        'address' => $user_address,
        'status' => $status_str,
        'type' => $type_str
    ];
    echo json_encode($updated_order);
    exit;
}

if ($method === 'POST' && $action === 'guest_order') {

    $input = json_decode(file_get_contents('php://input'), true);
    $name = $input['name'];
    $mobile = $input['phone'];
    $address = $input['address'];
    $items = $input['items'];
    $amount = $input['amount'];
    $discount = $input['discount'];
    $totalItems = $input['totalItems'];
    $payment_method = isset($input['paymentMethod']) ? $input['paymentMethod'] : '';
    $note = isset($input['special_note']) ? $input['special_note'] : '';
    $db = get_main_db();

    $type = $payment_method === 'cod' ? 1 : 2;

    $special_note = $name . " - " . $address . " - " . $note;
    $now = date('Y-m-d H:i:s');
    try {
        // Create order
        $stmt = $db->prepare("INSERT INTO orders (date, type, item_count, amount, discount, mobile, email, user_id, status, special_note) VALUES (?, ?, ?, ?, ?, ?, '', 0, 0, ?)");
        $result = $stmt->execute([$now, $type, $totalItems, $amount, $discount, $mobile, $special_note]);
        if (!$result) {
            throw new Exception('Failed to save guest order.');
        }
        $order_id = $db->lastInsertId();
        // Save order items
        $index_no = 0;
        foreach ($items as $i) {
            $shop = ($i['shop'] === 'stationery' || $i['shop'] == 1) ? 1 : 0;
            $item_code = $i['item_code'];
            $item_name = $i['name'];
            $qty = $i['qty'];
            $item_data_load = load_the_item_data($item_code, $i['shop']);
            if (!$item_data_load) {
                echo json_encode(['success' => false, 'error' => 'Item not found: ' . $item_code]);
                exit;
            }
            error_log("item_data_load: " . json_encode($item_data_load));
            $wp = isset($item_data_load['wp']) ? $item_data_load['wp'] : 0;
            $mrp = isset($item_data_load['mrp']) ? $item_data_load['mrp'] : 0;
            $discount = isset($item_data_load['discount']) ? $item_data_load['discount'] : 0;
            $batch_id = isset($item_data_load['batch_id']) ? $item_data_load['batch_id'] : null;
            $item_result = $db->prepare("INSERT INTO order_items (index_no, order_id, shop, item_code, item_name, qty, wp, mrp, discount, batch_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
                ->execute([$index_no, $order_id, $shop, $item_code, $item_name, $qty, $wp, $mrp, $discount, $batch_id]);
            if (!$item_result) {
                throw new Exception('Failed to save order item: ' . $item_code);
            }
            $index_no++;
        }
        echo json_encode(['success' => true, 'message' => 'Guest order received.', 'order_id' => $order_id]);
        exit;
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        exit;
    }
}

http_response_code(405);
echo json_encode(['error' => 'Method Not Allowed']);
exit;
?>
