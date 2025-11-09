<?php
error_log("Start Point: signup.php");
header('Content-Type: application/json');




function get_main_db() {
    $config = require __DIR__ . '/config.php';
    $db = new PDO("sqlite:" . $config['main_db']);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    return $db;
}

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method Not Allowed"]);
    exit;
}

// Get POST data (JSON)
$input = file_get_contents('php://input');
$data = json_decode($input, true);
$name = isset($data['name']) ? trim($data['name']) : '';
$mobile = isset($data['mobile']) ? trim($data['mobile']) : '';
$address = isset($data['address']) ? trim($data['address']) : '';
$email = isset($data['email']) ? trim($data['email']) : '';
$password = isset($data['password']) ? $data['password'] : '';

// Validate required fields
if (!$name || !$mobile || !$address || !$password) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Name, mobile, address, and password are required."]);
    exit;
}

try {
    $db = get_main_db();
    // Check for duplicate mobile or email
    $sql = "SELECT user_id FROM users WHERE mobile=? OR (email=? AND email != '')";
    $stmt = $db->prepare($sql);
    $stmt->execute([$mobile, $email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($user) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "User with this mobile or email already exists."]);
        exit;
    }
    // Insert new user
    $sql = "INSERT INTO users (name, mobile, email, address, password,  is_admin) VALUES (?, ?, ?, ?, ?, 0)";
    $stmt = $db->prepare($sql);
    $stmt->execute([$name, $mobile, $email, $address, $password]);
    $user_id = $db->lastInsertId();
    echo json_encode([
        "success" => true,
        "user_id" => $user_id,
        "name" => $name,
        "mobile" => $mobile,
        "email" => $email,
        "address" => $address
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
?>