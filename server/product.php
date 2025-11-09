
<?php
// backend.php (or api_products_stationery.php)
error_log("Start Point: product.php");

header('Content-Type: application/json');

$config = require __DIR__ . '/config.php';
$action = $_GET['action'] ?? null;

if ($action === 'get_items') {
    // Expect: ?action=get_items&shop=... (POST body: { item_codes: [...] })
    header('Content-Type: application/json');
    $shop = isset($_GET['shop']) ? $_GET['shop'] : 'stationery';
    $input = json_decode(file_get_contents('php://input'), true);
    $itemCodes = isset($input['item_codes']) ? $input['item_codes'] : [];
    if (!is_array($itemCodes) || count($itemCodes) === 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing or invalid item_codes']);
        exit;
    }
    // Get DB connection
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
    // Prepare query
    $placeholders = implode(',', array_fill(0, count($itemCodes), '?'));
    $sql = "SELECT item_code, name, mrp, discount_price FROM products WHERE item_code IN ($placeholders)";
    $stmt = $db->prepare($sql);
    $stmt->execute($itemCodes);
    $items = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(['items' => $items]);
    exit;
}

error_log("product.php point 1");
// Database path
if ($action == 'getProducts_stationery') {
    $db_path = $config['stationery_db'];
} elseif ($action == 'getProducts_diapers') {
    $db_path = $config['diapers_db'];
} elseif ($action == 'getProducts_services') {
    $db_path = $config['services_db'];
}
error_log("Using database: $db_path");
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
    $db = new PDO("sqlite:$db_path");
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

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
    $sql = "SELECT item_code, name, description, mrp, discount_price, stock, category_id, vendor_id, image 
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


?>