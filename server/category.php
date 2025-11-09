<?php

error_log("Start Point: category.php");

$config = require __DIR__ . '/config.php';

$shop = isset($_GET['shop']) ? $_GET['shop'] : 'stationery';
$db_path = ($shop === 'diapers') ? $config['diapers_db'] : $config['stationery_db'];
$order_by = ($shop === 'diapers') ? 'ORDER BY category_id' : 'ORDER BY name';

try {



    $db = new PDO("sqlite:$db_path");
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);


    $sql = "SELECT category_id, name FROM category $order_by";
    $stmt = $db->query($sql);
    $stmt->execute();
    $categories = [];
    error_log("category.php point 3");
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $categories[] = [
            'id' => $row['category_id'],
            'name' => $row['name']
        ];
        
    }
    echo json_encode($categories);
} catch (Exception $e) {
    http_response_code(500);
    
    echo json_encode(['error' => $e->getMessage()]);
}

?>