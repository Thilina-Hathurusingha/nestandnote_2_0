<?php
header('Content-Type: application/json');
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';
$shop = isset($_GET['shop']) ? $_GET['shop'] : 'stationery';

function get_db($shop) {
    $config = require __DIR__ . '/config.php';
    if ($shop === 'stationery') {
        $db = new PDO("sqlite:" . $config['stationery_db']);
    } else if ($shop === 'diapers') {
        $db = new PDO("sqlite:" . $config['diapers_db']);
    } else if ($shop === 'services') {
        $db = new PDO("sqlite:" . $config['services_db']);
    } else {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid shop type']);
        exit;
    }
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    return $db;
}


if ($method === 'GET' && $action === 'get_categories_by_vendor') {
    try {
        $vendor_id = isset($_GET['vendor_id']) ? $_GET['vendor_id'] : '';
        error_log("Get categories for vendor_id: $vendor_id in shop: $shop");
        if ($vendor_id === null || $vendor_id === '') {
            http_response_code(400);
            echo json_encode(['error' => 'Vendor ID required']);
            exit;
        }
        $db = get_db($shop);
        // Get category_ids from category_to_vendor
        $stmt = $db->prepare("SELECT category_id, count FROM category_to_vendor WHERE vendor_id = ?");
        $stmt->execute([$vendor_id]);
        $cat_rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        if (!$cat_rows || count($cat_rows) === 0) {
            echo json_encode([]);
            exit;
        }
        $cat_ids = array_column($cat_rows, 'category_id');
        $cat_count_map = [];
        foreach ($cat_rows as $cat_row) {
            $cat_count_map[$cat_row['category_id']] = $cat_row['count'];
        }
        // Get category names for those ids
        $in = str_repeat('?,', count($cat_ids) - 1) . '?';
        $cat_stmt = $db->prepare("SELECT category_id, name, category_code FROM category WHERE category_id IN ($in)");
        $cat_stmt->execute($cat_ids);
        $categories = $cat_stmt->fetchAll(PDO::FETCH_ASSOC);

        $result = array_map(function($row) use ($cat_count_map) {
            return [
                'id' => $row['category_id'],
                'name' => $row['name'],
                'item_count' => isset($cat_count_map[$row['category_id']]) ? $cat_count_map[$row['category_id']] : 0,
                'category_code' => $row['category_code']
            ];
        }, $categories);
        echo json_encode($result);
        exit;
    } catch (PDOException $e) {
        error_log('DB Error in get_categories_by_vendor: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Database error', 'details' => $e->getMessage()]);
        exit;
    } catch (Exception $e) {
        error_log('General Error in get_categories_by_vendor: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Server error', 'details' => $e->getMessage()]);
        exit;
    }
}

// Add new category
if ($method === 'POST' && $action === 'add_category') {
 
    http_response_code(400);
    echo json_encode(['error' => 'Not Supported']);
    exit;
    
}

// Edit category
if ($method === 'PUT' && $action === 'edit_category') {
    parse_str(file_get_contents('php://input'), $input);
    $category_id = isset($input['category_id']) ? $input['category_id'] : '';
    $name = isset($input['name']) ? trim($input['name']) : '';
    $vendor_id = isset($input['vendor_id']) ? $input['vendor_id'] : null;
    if (!$category_id || !$name) {
        http_response_code(400);
        echo json_encode(['error' => 'Category ID and name required']);
        exit;
    }
    $db = get_db($shop);
    $stmt = $db->prepare("UPDATE category SET name=?, vendor_id=? WHERE category_id=?");
    $stmt->execute([$name, $vendor_id, $category_id]);
    echo json_encode(['success' => true]);
    exit;
}

// Delete category
if ($method === 'DELETE' && $action === 'delete_category') {
    $category_id = isset($_GET['category_id']) ? $_GET['category_id'] : '';
    if (!$category_id) {
        http_response_code(400);
        echo json_encode(['error' => 'Category ID required']);
        exit;
    }
    $db = get_db($shop);
    $stmt = $db->prepare("DELETE FROM category WHERE category_id=?");
    $stmt->execute([$category_id]);
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method Not Allowed']);
exit;
?>
