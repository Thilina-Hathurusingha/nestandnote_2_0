<?php
header('Content-Type: application/json');
error_log("Start Point: manage_product.php");

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? null;

// Helper: get JSON input
function get_json_input() {
    $input = file_get_contents('php://input');
    return json_decode($input, true);
}

// Helper: update item_count in category table
function update_category_vendor_tables($shop, $category_id, $vendor_id, $delta) {
    error_log("ENTER update_category_vendor_tables ");
    try {
        error_log("Updating category_vendor tables for category_id: $category_id, vendor_id: $vendor_id, delta: $delta");
        $db = get_db($shop);
        // 1. Category table: increment item_count for category_id
        $stmt = $db->prepare("UPDATE category SET item_count = item_count + 1 WHERE category_id = ?");
        $stmt->execute([$category_id]);

        // 2. category_to_vendor: increment count for matching category_id and vendor_id
        $stmt = $db->prepare("UPDATE category_to_vendor SET count = count + 1 WHERE category_id = ? AND vendor_id = ?");
        $stmt->execute([$category_id, $vendor_id]);

        // 3. vendor table: increment item_count for vendor_id
        $stmt = $db->prepare("UPDATE vendor SET item_count = item_count + 1 WHERE vendor_id = ?");
        $stmt->execute([$vendor_id]);
    } catch (PDOException $e) {
        error_log('DB Error in update_category_vendor_tables: ' . $e->getMessage());
    } catch (Exception $e) {
        error_log('General Error in update_category_vendor_tables: ' . $e->getMessage());
    }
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

// Helper: save stock batch info
function save_stock_batch($db, $is_damaged, $item_code, $count, $in_stock, $wp, $mrp, $discount_price, $Remark) {
    $date = date('Y-m-d H:i:s');
    $stmt = $db->prepare("INSERT INTO stock_batch (date, is_damaged, item_code, quantity, in_stock, wp, mrp, discount_price, Remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([$date, $is_damaged, $item_code, $count, $in_stock, $wp, $mrp, $discount_price, $Remark]);
    return $db->lastInsertId();
}

// Add product or update stock (POST)
if ($method === 'POST') {
    // Update stock (from stock modal)
    if ($action === 'stock_update') {
        error_log("Stock update initiated");
        $rawPayload = file_get_contents("php://input");
        $data = json_decode($rawPayload, true);

        try {
            $input = get_json_input();
            $item_code = $input['item_code'] ?? null;
            $type = $input['type'] ?? null; // 'new' or 'damage'
            $count = isset($input['count']) ? intval($input['count']) : 0;
            $shop = $input['shop'] ;
            if (!$item_code || !$type || $count < 1) {
                http_response_code(400);
                echo json_encode(['error' => 'Missing or invalid data']);
                exit;
            }
            $db = get_db($shop);
            // Get current stock
            $stmt = $db->prepare("SELECT wp, mrp, discount_price, stock, batch_stock, batch_id FROM products WHERE item_code=?");
            $stmt->execute([$item_code]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$row) {
                http_response_code(404);
                echo json_encode(['error' => 'Product not found']);
                exit;
            }
            $current_stock = intval($row['stock']);
            $current_batch_stock = intval($row['batch_stock']);
            $current_wp = floatval($row['wp']);
            $current_mrp = floatval($row['mrp']);
            $current_discount_price = floatval($row['discount_price']);
            $current_batch_id = intval($row['batch_id']);

            $new_wp = isset($input['wp']) ? $input['wp'] : null;
            $new_mrp = isset($input['mrp']) ? $input['mrp'] : null;
            $new_in_stock = $count;
            $new_discount_price = isset($input['discount_price']) ? $input['discount_price'] : null;

            if ($type === 'new') {
                $new_stock = $current_stock + $count;
                $is_damage = false;

                //find the next batch to check current product is the last batch product
                $db = get_db($shop);
                // Find the next available batch (in_stock > 0), ordered by oldest
                $stmt = $db->prepare("SELECT id FROM stock_batch WHERE item_code=? AND in_stock > 0 AND id > ? ORDER BY date ASC LIMIT 1");
                $stmt->execute([$item_code, $current_batch_id]);
                $batch = $stmt->fetch(PDO::FETCH_ASSOC);
                if (!$batch) {
                    if($new_wp == $current_wp && $new_mrp == $current_mrp && $new_discount_price == $current_discount_price) {
                        $current_batch_stock = $current_batch_stock + $count;
                        $new_in_stock = 0;
                    }
                }
            } elseif ($type === 'damage') {
                $new_stock = max(0, $current_stock - $count);
                $is_damage = true;
            } else {
                http_response_code(400);
                echo json_encode(['error' => 'Invalid type']);
                exit;
            }

            if ($current_stock === 0){
                $stmt = $db->prepare("UPDATE products SET batch_stock=? WHERE item_code=?");
                $stmt->execute([$count, $item_code]);
            }

            $new_batch_id = save_stock_batch($db, $is_damage, $item_code, $count, $new_in_stock, $new_wp, $new_mrp, $new_discount_price, $input['remarks'] );

            $current_batch_id = $new_in_stock == 0 ? $new_batch_id : $current_batch_id;

            $stmt = $db->prepare("UPDATE products SET stock=?, batch_stock=?, batch_id=?  WHERE item_code=?");
            $stmt->execute([$new_stock, $current_batch_stock, $current_batch_id, $item_code]);
            echo json_encode(['success' => true, 'item_code' => $item_code, 'stock' => $new_stock]);
            exit;
        } catch (PDOException $e) {
            error_log('DB Error in stock_update: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Database error', 'details' => $e->getMessage()]);
            exit;
        } catch (Exception $e) {
            error_log('General Error in stock_update: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error', 'details' => $e->getMessage()]);
            exit;
        }
    }
    //Add new product
    if($action === 'add') {
        try{
            error_log("Adding new product");
            $shop = isset($_POST['shop']) ? $_POST['shop'] : 'stationery';
            $db = get_db($shop);
            $item_code = $_POST['product-code'];
            $image_dest = '';
            if (isset($_FILES['product-image']) && $_FILES['product-image']['error'] === UPLOAD_ERR_OK) {
                error_log("Image file uploaded: " . $_FILES['product-image']['name']);

                if($shop === 'diapers'){
                    $resource_dir = 'resource/diapers';
                }else if($shop === 'stationery'){
                    $resource_dir = 'resource/stationeries';
                }else{
                    $resource_dir = 'resource/others'; 
                }

                if (!is_dir($resource_dir)) {
                    mkdir($resource_dir, 0777, true);
                }
                $image_dest = "$resource_dir/$item_code.jpg";
                if (file_exists($image_dest)) {
                    unlink($image_dest);
                }
                if (move_uploaded_file($_FILES['product-image']['tmp_name'], $image_dest)) {
                    error_log("File moved successfully to $image_dest");
                } else {
                    error_log("move_uploaded_file failed from " . $_FILES['product-image']['tmp_name'] . " to $image_dest");
                }
            }
            error_log("adding product - image saved");
            error_log($_POST['product-stock']);
            error_log($_POST['product-wp']);
            $sql = "INSERT INTO products (name, category_id, vendor_id,  description, image, mrp, discount_price, item_code, stock,wp, batch_stock, batch_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)";
            $stmt = $db->prepare($sql);
            $stmt->execute([
                $_POST['product-name'],
                $_POST['product-category'],
                $_POST['product-vendor'],
                $_POST['product-desc'],
                $image_dest,
                $_POST['product-price'],
                $_POST['product-discountprice'],
                $item_code,
                $_POST['product-stock'] ? $_POST['product-stock'] : 0,
                $_POST['product-wp'] ?? 0,
                $_POST['product-stock'] ? $_POST['product-stock'] : 0,
            ]);
            // Update category item_count (+1)
            update_category_vendor_tables($shop, $_POST['product-category'], $_POST['product-vendor'], 1);
            echo json_encode(['success' => true, 'item_code' => $item_code]);
            exit;
        }
        catch (Exception $e) {
            error_log('General Error in add new product: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error', 'details' => $e->getMessage()]);
            exit;
        }
    }
    //edit existing product
    elseif($action === 'edit') {
        error_log("edit product ");
        // Expect ?item_code=...&shop=...
        $item_code = isset($_GET['item_code']) ? $_GET['item_code'] : '';
        $shop = isset($_POST['shop']) ? $_POST['shop'] : 'stationery';
        
        if (!$item_code) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing item_code']);
            exit;
        }
        $db = get_db($shop);
        $image_dest = null;
        if (isset($_FILES['product-image']) && $_FILES['product-image']['error'] === UPLOAD_ERR_OK) {

            if($shop === 'diapers'){
                $resource_dir = 'resource/diapers';
            }else if($shop === 'stationery'){
                $resource_dir = 'resource/stationeries';
            }else{
                $resource_dir = 'resource/others'; 
            }

            if (!is_dir($resource_dir)) {
                mkdir($resource_dir, 0777, true);
            }
            $image_dest = "$resource_dir/$item_code.jpg";
            if (file_exists($image_dest)) {
                unlink($image_dest);
            }
           
            move_uploaded_file($_FILES['product-image']['tmp_name'], $image_dest);
            error_log("edit product - image saved");
        } else {
            // If no new image uploaded, keep existing
            $stmt = $db->prepare("SELECT image FROM products WHERE item_code=?");
            $stmt->execute([$item_code]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            $image_dest = $row ? $row['image'] : null;
        }
        
         // Use $_POST and $_FILES for multipart/form-data
        $sql = "UPDATE products SET name=?, description=?, image=?, mrp=?, discount_price=? WHERE item_code=?";
        $stmt = $db->prepare($sql);
        $stmt->execute([
            $_POST['product-name'],
            $_POST['product-desc'],
            $image_dest,
            $_POST['product-price'],
            $_POST['product-discountprice'],
            $item_code
        ]);
        exit;

    }
    
    
}


// Delete product (DELETE)
if ($method === 'DELETE') {
    error_log("Deleting product");
    // Expect ?item_code=...&shop=...
    $item_code = isset($_GET['item_code']) ? $_GET['item_code'] : '';
    $shop = isset($_GET['shop']) ? $_GET['shop'] : 'stationery';
    if (!$item_code || !$shop) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing item_code']);
        exit;
    }
    $db = get_db($shop);
    // Get category_id before deleting
    $stmt = $db->prepare("SELECT category_id, vendor_id FROM products WHERE item_code=?");
    $stmt->execute([$item_code]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    $category_id = $row ? $row['category_id'] : null;
    $vendor_id = $row ? $row['vendor_id'] : null;

    $sql = "DELETE FROM products WHERE item_code=?";
    $stmt = $db->prepare($sql);
    $stmt->execute([$item_code]);

    //TODO: save the delete product in deleted_products table

    echo json_encode(['success' => true, 'item_code' => $item_code]);
    exit;
}


if ($method === 'GET'){
    // --- New: getNextBatch for POS ---
    if ($action === 'getNextBatch') {
        $item_code = isset($_GET['item_code']) ? $_GET['item_code'] : '';
        $old_batch_id   = isset($_GET['batch_id']) ? intval($_GET['batch_id']) : 0;
        $shop = isset($_GET['shop']) ? $_GET['shop'] : 'stationery';
        if (!$item_code) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing item_code']);
            exit;
        }
        $db = get_db($shop);
        // Find the next available batch (in_stock > 0), ordered by oldest
        $stmt = $db->prepare("SELECT id, mrp, discount_price, in_stock FROM stock_batch WHERE item_code=? AND in_stock > 0 AND id > ? ORDER BY date ASC LIMIT 1");
        $stmt->execute([$item_code, $old_batch_id]);
        $batch = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$batch) {
            http_response_code(404);
            echo json_encode(['error' => 'No more stock batches available']);
            exit;
        }
        echo json_encode([
            'batch_id' => $batch['id'],
            'mrp' => floatval($batch['mrp']),
            'discount_price' => isset($batch['discount_price']) ? floatval($batch['discount_price']) : null,
            'batch_stock' => intval($batch['in_stock'])
        ]);
        exit;
    }

    //load product data
    else{
        error_log("Fetching products");
        // Get query parameters
        $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 8;
        $category_id = isset($_GET['category_id']) ? intval($_GET['category_id']) : null;
        $search = isset($_GET['search']) ? trim($_GET['search']) : '';
        $sort = isset($_GET['sort']) ? $_GET['sort'] : 'default';

        // Calculate offset
        $offset = ($page - 1) * $limit;

        // Build WHERE clause
        $where = [];
        $params = [];
        if ($category_id) {
            $where[] = "category_id = ?";
            $params[] = $category_id;
        }
        if ($search) {
            $where[] = "(name LIKE ? OR description LIKE ?)";
            $params[] = "%$search%";
            $params[] = "%$search%";
        }
        $where_clause = $where ? "WHERE " . implode(" AND ", $where) : "";

        // Get total count
        try {
            if ($action == 'getProducts_stationery') {
                $db = get_db('stationery'); 
            } elseif ($action == 'getProducts_diapers') {
                $db = get_db('diapers');
            } elseif ($action == 'getProducts_services') {
                $db = get_db('services');
            }
            //$db = new PDO("sqlite:$db_path");
            //$db->setAttribute(PDO::ERRMODE, PDO::ERRMODE_EXCEPTION);

            $count_sql = "SELECT COUNT(*) as total FROM products $where_clause";
            $stmt = $db->prepare($count_sql);
            $stmt->execute($params);
            $total_count = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Sort
            $order_by = '';
            if ($sort == 'price_asc') {
                $order_by = 'ORDER BY discount_price ASC';
            } elseif ($sort == 'price_desc') {
                $order_by = 'ORDER BY discount_price DESC';
            } elseif ($sort == 'name_asc') {
                $order_by = 'ORDER BY name ASC';
            }

            // Get products
            $sql = "SELECT item_code, name, description, wp, mrp, discount_price, stock, batch_stock, batch_id, category_id, vendor_id, image 
                    FROM products 
                    $where_clause
                    $order_by
                    LIMIT ? OFFSET ?";
            $query_params = array_merge($params, [$limit, $offset]);
            $stmt = $db->prepare($sql);
            $stmt->execute($query_params);
            $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Pagination info
            $total_pages = ceil($total_count / $limit);

            echo json_encode([
                'products' => $products,
                'pagination' => [
                    'current_page' => $page,
                    'total_pages' => $total_pages,
                    'total_items' => $total_count,
                    'items_per_page' => $limit,
                    'has_next' => $page < $total_pages,
                    'has_prev' => $page > 1
                ]
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['error' => $e->getMessage()]);
        }
        exit;
    }
}


http_response_code(405);
echo json_encode(['error' => 'Method Not Allowed']);
exit;
?>
