<?php
header('Content-Type: application/json');
error_log("Start Point: pos.php");


function get_main_db() {
    $config = require __DIR__ . '/config.php';
    $db = new PDO("sqlite:" . $config['main_db']);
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

function load_next_batch_to_product_table($item_code, $batch_id, $db) {
    error_log("Loading next batch for item_code: $item_code, current batch_id: $batch_id");
    
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->exec('PRAGMA busy_timeout = 5000'); // Important for SQLite

    try {
        // Get all next batches (id > $batch_id, in_stock > 0)
        $stmt = $db->prepare("SELECT * FROM stock_batch WHERE item_code = ? AND in_stock > 0 AND id > ? ORDER BY id ASC");
        $stmt->execute([$item_code, $batch_id]);
        $batches = $stmt->fetchAll(PDO::FETCH_ASSOC);
        if (!$batches || count($batches) === 0) {
            error_log("No next batch found for item_code: $item_code after batch_id: $batch_id");
            return null;
        }

        // Use the first batch's discount_price as the reference
        $first = $batches[0];
        $target_discount_price = $first['discount_price'];
        $target_wp = $first['wp'];
        $target_mrp = $first['mrp'];
        $total_in_stock = 0;
        $last_batch_id = $first['id'];
        foreach ($batches as $batch) {
            if ($batch['discount_price'] == $target_discount_price) {
                $total_in_stock += $batch['in_stock'];
                $last_batch_id = $batch['id'];

                // Set in_stock to zero for this batch
                $update_stmt = $db->prepare("UPDATE stock_batch SET in_stock = 0 WHERE id = ?");
                $update_stmt->execute([$batch['id']]);
            } else {
                break; // Stop at first different discount_price
            }
        }
        error_log("Next batch group: batch_id=$last_batch_id, discount_price=$target_discount_price, total_in_stock=$total_in_stock");
        // Update the product table with the new batch_id and summed batch_stock
        $stmt = $db->prepare("UPDATE products SET batch_id = ?, batch_stock = ?, mrp = ?, wp = ?, discount_price = ? WHERE item_code = ?");
        $stmt->execute([$last_batch_id, $total_in_stock, $target_mrp, $target_wp, $target_discount_price, $item_code]);



        // Return info about the batch group
        return [
            'batch_id' => $last_batch_id,
            'discount_price' => $target_discount_price,
            'batch_stock' => $total_in_stock
        ];
    } catch (PDOException $e) {
        error_log("Error loading next batch: " . $e->getMessage());
        return null;
    }
}

function reduce_stock_for_items($items, $pdb) {
    error_log("Reducing stock for items: " . json_encode($items));
    try {
        foreach ($items as $item) {
            $item_code = $item['item_code'];
            $qty = $item['qty'];
            $shop = $item['shop'];


            if ($item['is_new_batch']) {
                error_log("Reducing stock for new batch item: $item_code, Qty: $qty");
                //reduce the total stock count from the product table
                $stmt = $pdb[$shop]->prepare("UPDATE products SET stock = stock - ? WHERE item_code = ?");
                if (!$stmt->execute([$qty, $item_code])) return false;

                //reduce the stock from stock_batch
                $stmt = $pdb[$shop]->prepare("UPDATE stock_batch SET in_stock = in_stock - ? WHERE id = ?");
                if (!$stmt->execute([$qty, $item['batch_id']])) return false;
            }
            else{
                //reduce the total stock count and batch stock count from the product table
                $stmt = $pdb[$shop]->prepare("UPDATE products SET stock = stock - ?, batch_stock = batch_stock - ? WHERE item_code = ?");
                if (!$stmt->execute([$qty, $qty, $item_code])) return false;

                // After reducing, check if batch_stock is now empty/zero, and if so, load next batch
                $check = $pdb[$shop]->prepare("SELECT batch_stock, stock FROM products WHERE item_code = ?");
                $check->execute([$item_code]);
                $row = $check->fetch(PDO::FETCH_ASSOC);
                error_log("Checking batch stock for item_code: $item_code, Batch stock: " . $row['batch_stock'] . ", Stock: " . $row['stock']);
                if ($row && (is_null($row['batch_stock']) || intval($row['batch_stock']) <= 0) && $row['stock'] > 0) {
                    error_log("Batch stock is empty for item_code: $item_code, loading next batch.");
                    // Get current batch_id
                    $batch_id_stmt = $pdb[$shop]->prepare("SELECT batch_id FROM products WHERE item_code = ?");
                    $batch_id_stmt->execute([$item_code]);
                    $batch_row = $batch_id_stmt->fetch(PDO::FETCH_ASSOC);
                    $current_batch_id = $batch_row ? intval($batch_row['batch_id']) : 0;
                    // Load next batch
                    error_log("call load_next_batch_to_product_table($item_code, $current_batch_id)");
                    load_next_batch_to_product_table($item_code, $current_batch_id, $pdb[$shop]);
                }
            }
        }
        return true;
    } catch (Exception $e) {
        error_log('Error reducing stock: ' . $e->getMessage());
        return false;
    }
}

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'POST') {

    try{
        $input = json_decode(file_get_contents('php://input'), true);
        $user_id = isset($input['user_id']) ? $input['user_id'] : '';
        if (!$user_id) {
            echo json_encode(['success' => false, 'error' => 'User ID is required']);
            exit;
        }
        $items = isset($input['items']) ? $input['items'] : [];
        $amount = isset($input['amount']) ? $input['amount'] : 0;
        $discount = isset($input['discount']) ? $input['discount'] : 0;
        $totalItems = isset($input['totalItems']) ? $input['totalItems'] : 0;
        $address = isset($input['address']) ? $input['address'] : '';
        $special_note = isset($input['special_note']) ? $input['special_note'] : '';

        // Validate MRP for each item (except item_code 'NN000')
        error_log("Validating MRP for items: " . json_encode($items));

        //create database object
        $pdb = [
            "stationery" => get_db("stationery"),
            "diapers" => get_db("diapers"),
            "services" => get_db("services")
        ];

        foreach ($items as &$i) {
            $item_code = $i['item_code'];
            if ($item_code === 'NNA1' || $item_code ==='NNA2') {
                $i['is_new_batch'] = false; 
                continue; // Special case, skip validation
            }
            //get the data from product table
            $shop = $i['shop'];
            $stmt = $pdb[$shop]->prepare("SELECT discount_price, batch_id, wp, mrp FROM products WHERE item_code = ?");
            $stmt->execute([$item_code]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$row) {
                echo json_encode(['success' => false, 'error' => "Product not found for item_code $item_code"]);
                exit;
            }

            //check the batch (Default FIFO)
            $db_batch_id = floatval($row['batch_id']);
            $req_batch_id = isset($i['batch_id']) ? floatval($i['batch_id']) : 0;
            if ($db_batch_id != $req_batch_id) {
                //if batch isn't match get the correct batch data
                error_log("Batch ID mismatch for item_code: $item_code, DB batch_id: $db_batch_id, Requested batch_id: $req_batch_id");
                $stmt = $pdb[$shop]->prepare("SELECT discount_price FROM stock_batch WHERE item_code = ? AND id = ?");
                $stmt->execute([$item_code, $req_batch_id]);
                $row = $stmt->fetch(PDO::FETCH_ASSOC);
                if (!$row) {
                    echo json_encode(['success' => false, 'error' => "Product not found for item_code $item_code"]);
                    exit;
                }
                $i['is_new_batch'] = true;
                error_log("Using new batch item : " . json_encode($i));
            }
            else{
                $i['is_new_batch'] = false; 
            }

            $i['mrp'] = floatval($row['mrp']);
            $i['wp'] = floatval($row['wp']);
            $i['discount_price'] = floatval($row['discount_price']);

            //check the price is correct or not
            $db_discount_price = floatval($row['discount_price']);
            $req_discount_price = isset($i['discount_price']) ? floatval($i['discount_price']) : 0;
            error_log("Validating item_code: $item_code, DB discount price: $db_discount_price, Requested discount price: $req_discount_price");

            if ($db_discount_price != $req_discount_price) {
                echo json_encode(['success' => false, 'error' => "Discount price mismatch for item_code $item_code. Expected $db_discount_price, got $req_discount_price"]);
                exit;
            }
            unset($i);
        }
        error_log("All items validated successfully: " . json_encode($items));

        //save order
        $db = get_main_db();
        $now = date('Y-m-d H:i:s');
        $stmt = $db->prepare("INSERT INTO orders (date, type, item_count, amount, discount, mobile, email, user_id, status, special_note) VALUES (?, ?, ?, ?, ?, '', '', ?, 3, ?)");
        $stmt->execute([$now, 0, $totalItems, $amount, $discount, $user_id, $special_note]);
        $order_id = $db->lastInsertId();

        // Save order items
        error_log("before All items saved : " . json_encode($items));
        $index_no = 0;
        foreach ($items as $j) {
            error_log("Saving order item: " . json_encode($j) ." -> ".  json_encode($items));
            if($j['shop'] === 'stationery') {
                $shop_index = 1;
            } elseif($j['shop'] === 'diapers') {
                $shop_index = 0;
            } elseif($j['shop'] === 'services') {
                $shop_index = 2; // Default to service if unknown
            }
            $item_code = $j['item_code'];
            $item_name = $j['name'];
            $qty = $j['qty'];
            $mrp = isset($j['mrp']) ? $j['mrp'] : 0;
            $discount = isset($j['discount_price']) ? $j['discount_price'] : 0;
            $batch_id = isset($j['batch_id']) ? $j['batch_id'] : 0;

            if( 'NNA2' == $item_code){
                $wp = $j['cost'];
            }else{
                $wp = isset($j['wp']) ? $j['wp'] : 0;
            }
            
            $db->prepare("INSERT INTO order_items (index_no, order_id, shop, item_code, item_name, qty, wp, mrp, discount, batch_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
                ->execute([$index_no, $order_id, $shop_index, $item_code, $item_name, $qty, $wp, $mrp, $discount, $batch_id]);
            $index_no++;
        }
    }
    catch (Exception $e) {
        error_log('Error saving POS order: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to save POS order.']);
        exit;
    }

    // For every item_code 'NNP001', 'NNP002', 'NNP003', 'NNP004', add a new item 'PETA01'
    foreach ($items as $item) {
        if ($item['item_code'] === 'NNP001' || $item['item_code'] ==='NNP002' || $item['item_code'] === 'NNP003' || $item['item_code'] ==='NNP004' || $item['item_code'] === 'NNA2') {
            $items[] = [
                'item_code' => $item['item_code_2'],
                'qty' => $item['qty'],
                'shop' => 'stationery',
                'batch_id' => 0,
                'is_new_batch' => false,
            ];
        }
    }
    error_log("after adding papaers " . json_encode($items));

    // Reduce stock for POS order
    $stock_ok = reduce_stock_for_items($items, $pdb);
    if (!$stock_ok) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to update stock after order save.']);
        exit;
    }
    echo json_encode(['success' => true, 'message' => 'POS order saved.', 'order_id' => $order_id]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method Not Allowed']);
exit;
?>
