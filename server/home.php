<?php

error_log("Start Point: home.php");
$config = require __DIR__ . '/config.php';

// home.php
header('Content-Type: application/json');

if (isset($_GET['action']) && $_GET['action'] === 'getProducts_popular') {
    $count = isset($_GET['count']) ? intval($_GET['count']) : 1;

    // Query for popular products
    $query = "SELECT item_code, name, description, mrp, discount_price, stock, category_id, vendor_id 
        FROM products
        ORDER BY 
        CASE
        WHEN discount_price != 0.00 THEN mrp - discount_price
        ELSE  mrp - mrp
        END DESC
        LIMIT ?";

    $result = [
        'stationery' => [],
        'diaper' => []
    ];

    // Get stationery popular data
    try {
        $db = new PDO("sqlite:{$config['stationery_db']}");
        $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $stmt = $db->prepare($query);
        $stmt->execute([$count]);
        $result['stationery'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => $e->getMessage()]);
        exit;
    }

    // Get diapers popular data
    try {
        $db = new PDO("sqlite:{$config['diapers_db']}");
        $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $stmt = $db->prepare($query);
        $stmt->execute([$count]);
        $result['diaper'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => $e->getMessage()]);
        exit;
    }

    echo json_encode($result);
    exit;
}

// ...other home.php code...
?>
