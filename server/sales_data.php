<?php
function get_filtered_order_ids($db, $start_date, $end_date, $shop_type) {
    $where = [];
    $params = [];
    if ($start_date) {
        $where[] = 'date >= ?';
        $params[] = $start_date;
    }
    if ($end_date) {
        $where[] = 'date <= ?';
        $params[] = $end_date;
    }
    if ($shop_type !== 'all') {
        $where[] = 'order_type = ?';
        $params[] = $shop_type;
    }
    $where_clause = $where ? ('WHERE ' . implode(' AND ', $where)) : '';
    $sql = "SELECT order_id FROM orders $where_clause";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $order_ids = [];
    foreach ($results as $row) {
        $order_ids[] = $row['order_id'];
    }
    return $order_ids;
}

header('Content-Type: application/json');
require_once __DIR__ . '/config.php';

function get_db() {
    $config = require __DIR__ . '/config.php';
    $db = new PDO("sqlite:" . $config['main_db']);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    return $db;
}

function get_filters() {
    $start_date = isset($_GET['start_date']) ? $_GET['start_date'] : null;
    $end_date = isset($_GET['end_date']) ? $_GET['end_date'] : null;
    $shop_type = isset($_GET['shop_type']) ? $_GET['shop_type'] : 'all';
    $product_type = isset($_GET['product_type']) ? $_GET['product_type'] : 'all';
    return [$start_date, $end_date, $shop_type, $product_type];
}


$action = isset($_GET['action']) ? $_GET['action'] : '';
try {
    $db = get_db();
    if ($action === 'loadSalesSummary') {
        list($start_date, $end_date, $shop_type, $product_type) = get_filters();
        error_log("Loading sales summary with filters: " . json_encode([
            'start_date' => $start_date,
            'end_date' => $end_date,
            'shop_type' => $shop_type,
            'product_type' => $product_type
        ]));
        $order_ids = get_filtered_order_ids($db, $start_date, $end_date, $shop_type);
        error_log("Found order IDs: " . json_encode($order_ids));
        if (count($order_ids) === 0) {
            echo json_encode(['total_sale' => 0, 'total_cost' => 0, 'net_profit' => 0]);
            exit;
        }
        // Build product type filter
        $item_where = [];
        $item_params = $order_ids;
        $item_where[] = 'order_id IN (' . implode(',', array_fill(0, count($order_ids), '?')) . ')';
        if ($product_type !== 'all') {
            if ($product_type === 'ours') {
                $item_where[] = "type = 'service'";
            } else {
                $item_where[] = "type = ?";
                $item_params[] = $product_type;
            }
        }
        $item_where_clause = $item_where ? ('WHERE ' . implode(' AND ', $item_where)) : '';
        $sql = "SELECT SUM(discount * qty) as total_sale, SUM(wp * qty) as total_cost FROM order_items $item_where_clause";
        $stmt = $db->prepare($sql);
        $stmt->execute($item_params);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        $total_sale = floatval($row['total_sale'] ?? 0);
        $total_cost = floatval($row['total_cost'] ?? 0);
        $net_profit = $total_sale - $total_cost;
        echo json_encode([
            'total_sale' => $total_sale,
            'total_cost' => $total_cost,
            'net_profit' => $net_profit
        ]);
        exit;
    }

    if ($action === 'loadDaitlySale') {
        list($start_date, $end_date, $shop_type, $product_type) = get_filters();
        $where = [];
        $params = [];
        // Use the same filter logic as summary, but get order_id and date
        if ($start_date) {
            $where[] = 'date >= ?';
            $params[] = $start_date;
        }
        if ($end_date) {
            $where[] = 'date <= ?';
            $params[] = $end_date;
        }
        if ($shop_type !== 'all') {
            $where[] = 'order_type = ?';
            $params[] = $shop_type;
        }
        $where_clause = $where ? ('WHERE ' . implode(' AND ', $where)) : '';
        $sql = "SELECT order_id, date FROM orders $where_clause ORDER BY date ASC";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $daily = [];
        foreach ($orders as $order) {
            $order_id = $order['order_id'];
            $date_full = $order['date'];
            // Only use the date part (YYYY-MM-DD)
            $date = substr($date_full, 0, 10);
            // Build product type filter
            $item_where = ["order_id = ?"];
            $item_params = [$order_id];
            if ($product_type !== 'all') {
                if ($product_type === 'ours') {
                    $item_where[] = "type = 'service'";
                } else {
                    $item_where[] = "type = ?";
                    $item_params[] = $product_type;
                }
            }
            $item_where_clause = $item_where ? ('WHERE ' . implode(' AND ', $item_where)) : '';
            $sql_item = "SELECT SUM(discount * qty) as sale, SUM(wp * qty) as cost FROM order_items $item_where_clause";
            error_log("SQL for item sales: $sql_item");
            $stmt_item = $db->prepare($sql_item);
            $stmt_item->execute($item_params);
            $row_item = $stmt_item->fetch(PDO::FETCH_ASSOC);
            error_log("Item sales row: " . json_encode($row_item));
            $sale = floatval($row_item['sale'] ?? 0);
            $cost = floatval($row_item['cost'] ?? 0);
            $profit = $sale - $cost;
            if (!isset($daily[$date])) {
                $daily[$date] = ['sale' => 0, 'profit' => 0];
            }
            $daily[$date]['sale'] += $sale;
            $daily[$date]['profit'] += $profit;
        }
        $labels = array_keys($daily);
        $combined_data = array_map(function($d) {
            return [
                'total' => $d['sale'] + $d['profit'],
                'sale' => $d['sale'],
                'profit' => $d['profit']
            ];
        }, array_values($daily));
        // For frontend compatibility, also send separate arrays
        $sales_data = array_map(function($d) { return $d['sale']; }, array_values($daily));
        $profit_data = array_map(function($d) { return $d['profit']; }, array_values($daily));
        echo json_encode([
            'labels' => $labels,
            'data' => $sales_data,
            'profit_data' => $profit_data,
            'combined_data' => $combined_data
        ]);
        exit;
    }

    http_response_code(400);
    echo json_encode(['error' => 'Invalid action']);
    exit;
} catch (PDOException $e) {
    error_log('DB Error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Database error', 'details' => $e->getMessage()]);
    exit;
} catch (Exception $e) {
    error_log('General Error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Server error', 'details' => $e->getMessage()]);
    exit;
}
