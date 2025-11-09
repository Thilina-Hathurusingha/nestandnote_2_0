<?php
header('Content-Type: application/json');
error_log("manage_vendor Request received: " . json_encode($_REQUEST));
require_once __DIR__ . '/config.php';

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

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';
$shop = isset($_GET['shop']) ? $_GET['shop'] : 'stationery';

if ($method === 'GET' && $action === 'get_vendors') {
    $db = get_db($shop);
    $stmt = $db->query("SELECT vendor_id, name, vendors_code FROM vendor ORDER BY name");
    $vendors = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($vendors);
    exit;
}

if ($method === 'POST' && $action === 'add_vendor') {
    error_log("Adding new vendor in shop: $shop");
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $name = trim($input['name']);
        $vendors_code = isset($input['vendors_code']) ? $input['vendors_code'] : '';
        error_log("Vendor name to add: '$name', vendors_code: '$vendors_code'");
        if (!$name) {
            http_response_code(400);
            echo json_encode(['error' => 'Vendor name required']);
            exit;
        }
        $db = get_db($shop);
        // Insert vendor with required fields
        $stmt = $db->prepare("INSERT INTO vendor (name, item_count, vendors_code) VALUES (?, 0, ?)");
        $stmt->execute([$name, $vendors_code]);
        $vendor_id = $db->lastInsertId();

        // Fill category_to_vendor for all categories
        $cat_stmt = $db->query("SELECT category_id FROM category");
        $categories = $cat_stmt->fetchAll(PDO::FETCH_COLUMN, 0);
        $ctv_stmt = $db->prepare("INSERT INTO category_to_vendor (vendor_id, category_id, count) VALUES (?, ?, 0)");
        foreach ($categories as $cat_id) {
            $ctv_stmt->execute([$vendor_id, $cat_id]);
        }

        echo json_encode(['success' => true, 'vendor_id' => $vendor_id]);
        exit;
    } catch (PDOException $e) {
        error_log('DB Error in add_vendor: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Database error', 'details' => $e->getMessage()]);
        exit;
    } catch (Exception $e) {
        error_log('General Error in add_vendor: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Server error', 'details' => $e->getMessage()]);
        exit;
    }
}

if ($method === 'PUT' && $action === 'edit_vendor') {
    parse_str(file_get_contents('php://input'), $input);
    $vendor_id = $input['vendor_id'];
    $name = trim($input['name']);
    if (!$vendor_id || !$name) {
        http_response_code(400);
        echo json_encode(['error' => 'Vendor ID and name required']);
        exit;
    }
    $db = get_db($shop);
    $stmt = $db->prepare("UPDATE vendor SET name=? WHERE vendor_id=?");
    $stmt->execute([$name, $vendor_id]);
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method Not Allowed']);
exit;
?>
