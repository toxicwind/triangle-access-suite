<?php
/**
 * Plugin Name: Triangle Accessibility Suite
 * Plugin URI: https://triangleaccessibility.com/suite
 * Description: Real-time accessibility scanner, contrast analyzer, screen reader simulator, and WCAG 2.2 AA compliance checker. Integrates with Triangle Accessibility remediation services.
 * Version: 1.0.0
 * Author: Triangle Accessibility
 * Author URI: https://triangleaccessibility.com
 * License: GPL-2.0+
 * License URI: http://www.gnu.org/licenses/gpl-2.0.txt
 * Text Domain: triangle-accessibility-suite
 * Domain Path: /languages
 * Requires at least: 6.0
 * Requires PHP: 8.0
 */

if (!defined('ABSPATH')) {
    exit;
}

define('TAS_VERSION', '1.0.0');
define('TAS_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('TAS_PLUGIN_URL', plugin_dir_url(__FILE__));

class Triangle_Accessibility_Suite {

    private static $instance = null;
    private $options;

    public static function get_instance() {
        if (null === self::$instance) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        $this->options = get_option('triangle_accessibility_suite_options', [
            'enabled' => true,
            'widget_position' => 'bottom-right',
            'auto_scan' => true,
            'show_badge' => true,
            'api_key' => '',
            'primary_color' => '#00D4AA',
            'enable_high_contrast' => true,
            'enable_large_text' => true,
            'enable_dyslexia_font' => true,
            'enable_reduce_motion' => true,
            'enable_reading_guide' => true,
            'enable_focus_mode' => true,
        ]);

        add_action('init', [$this, 'init']);
        add_action('admin_menu', [$this, 'add_admin_menu']);
        add_action('admin_init', [$this, 'register_settings']);
        add_action('wp_enqueue_scripts', [$this, 'enqueue_scripts']);
        add_action('wp_footer', [$this, 'inject_widget']);
        add_action('admin_notices', [$this, 'admin_notices']);
        add_filter('plugin_action_links_' . plugin_basename(__FILE__), [$this, 'add_action_links']);

        // REST API
        add_action('rest_api_init', [$this, 'register_rest_routes']);
    }

    public function init() {
        load_plugin_textdomain('triangle-accessibility-suite', false, dirname(plugin_basename(__FILE__)) . '/languages');
    }

    public function enqueue_scripts() {
        if (!$this->options['enabled']) return;

        wp_enqueue_style(
            'triangle-accessibility-suite',
            TAS_PLUGIN_URL . 'assets/widget.css',
            [],
            TAS_VERSION
        );

        wp_enqueue_script(
            'triangle-accessibility-suite',
            TAS_PLUGIN_URL . 'assets/widget.js',
            [],
            TAS_VERSION,
            true
        );

        wp_localize_script('triangle-accessibility-suite', 'triangleAccessibilitySuite', [
            'ajaxUrl' => admin_url('admin-ajax.php'),
            'restUrl' => rest_url('triangle-accessibility-suite/v1'),
            'nonce' => wp_create_nonce('wp_rest'),
            'options' => $this->options,
            'strings' => [
                'highContrast' => __('High Contrast', 'triangle-accessibility-suite'),
                'largeText' => __('Large Text', 'triangle-accessibility-suite'),
                'dyslexiaFont' => __('Dyslexia Font', 'triangle-accessibility-suite'),
                'reduceMotion' => __('Reduce Motion', 'triangle-accessibility-suite'),
                'readingGuide' => __('Reading Guide', 'triangle-accessibility-suite'),
                'focusMode' => __('Focus Mode', 'triangle-accessibility-suite'),
                'scanPage' => __('Scan This Page', 'triangle-accessibility-suite'),
                'score' => __('Score', 'triangle-accessibility-suite'),
                'poweredBy' => __('Powered by', 'triangle-accessibility-suite'),
            ],
        ]);
    }

    public function inject_widget() {
        if (!$this->options['enabled']) return;

        $position = esc_attr($this->options['widget_position']);
        $color = esc_attr($this->options['primary_color']);
        $auto_scan = $this->options['auto_scan'] ? 'true' : 'false';

        echo "<!-- Triangle Accessibility Suite Widget -->
";
        echo "<script>
";
        echo "window.triangleAccessibilityConfig = {
";
        echo "  position: '{$position}',
";
        echo "  color: '{$color}',
";
        echo "  autoScan: {$auto_scan}
";
        echo "};
";
        echo "</script>
";
    }

    public function add_admin_menu() {
        add_menu_page(
            __('Triangle Accessibility Suite', 'triangle-accessibility-suite'),
            __('Accessibility', 'triangle-accessibility-suite'),
            'manage_options',
            'triangle-accessibility-suite',
            [$this, 'render_dashboard'],
            'dashicons-universal-access',
            30
        );

        add_submenu_page(
            'triangle-accessibility-suite',
            __('Dashboard', 'triangle-accessibility-suite'),
            __('Dashboard', 'triangle-accessibility-suite'),
            'manage_options',
            'triangle-accessibility-suite',
            [$this, 'render_dashboard']
        );

        add_submenu_page(
            'triangle-accessibility-suite',
            __('Settings', 'triangle-accessibility-suite'),
            __('Settings', 'triangle-accessibility-suite'),
            'manage_options',
            'triangle-accessibility-suite-settings',
            [$this, 'render_settings']
        );

        add_submenu_page(
            'triangle-accessibility-suite',
            __('Scan Results', 'triangle-accessibility-suite'),
            __('Scan Results', 'triangle-accessibility-suite'),
            'manage_options',
            'triangle-accessibility-suite-scans',
            [$this, 'render_scans']
        );
    }

    public function register_settings() {
        register_setting('triangle_accessibility_suite', 'triangle_accessibility_suite_options');

        add_settings_section(
            'tas_general',
            __('General Settings', 'triangle-accessibility-suite'),
            null,
            'triangle-accessibility-suite-settings'
        );

        add_settings_field(
            'tas_enabled',
            __('Enable Widget', 'triangle-accessibility-suite'),
            [$this, 'render_checkbox_field'],
            'triangle-accessibility-suite-settings',
            'tas_general',
            ['label_for' => 'tas_enabled', 'name' => 'enabled']
        );

        add_settings_field(
            'tas_api_key',
            __('Triangle API Key', 'triangle-accessibility-suite'),
            [$this, 'render_text_field'],
            'triangle-accessibility-suite-settings',
            'tas_general',
            ['label_for' => 'tas_api_key', 'name' => 'api_key', 'description' => __('Get your API key from triangleaccessibility.com/dashboard', 'triangle-accessibility-suite')]
        );
    }

    public function render_checkbox_field($args) {
        $name = $args['name'];
        $checked = $this->options[$name] ? 'checked' : '';
        echo "<input type='checkbox' id='{$args['label_for']}' name='triangle_accessibility_suite_options[{$name}]' value='1' {$checked} />";
    }

    public function render_text_field($args) {
        $name = $args['name'];
        $value = esc_attr($this->options[$name]);
        echo "<input type='text' id='{$args['label_for']}' name='triangle_accessibility_suite_options[{$name}]' value='{$value}' class='regular-text' />";
        if (!empty($args['description'])) {
            echo "<p class='description'>{$args['description']}</p>";
        }
    }

    public function render_dashboard() {
        $scans = get_option('triangle_accessibility_suite_scans', []);
        $latest = !empty($scans) ? end($scans) : null;
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>

            <div class="tas-dashboard-grid">
                <div class="tas-card">
                    <h2><?php _e('Accessibility Score', 'triangle-accessibility-suite'); ?></h2>
                    <div class="tas-score-display">
                        <span class="tas-score-number"><?php echo $latest ? esc_html($latest['score']) : '--'; ?></span>
                        <span class="tas-score-label">/100</span>
                    </div>
                    <?php if ($latest): ?>
                        <p><?php printf(__('Last scanned: %s', 'triangle-accessibility-suite'), human_time_diff(strtotime($latest['timestamp'])) . ' ago'); ?></p>
                    <?php endif; ?>
                </div>

                <div class="tas-card">
                    <h2><?php _e('Quick Actions', 'triangle-accessibility-suite'); ?></h2>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=triangle-accessibility-suite-settings')); ?>" class="button button-primary">
                        <?php _e('Configure Settings', 'triangle-accessibility-suite'); ?>
                    </a>
                    <a href="https://triangleaccessibility.com/quote" target="_blank" class="button">
                        <?php _e('Get Remediation Quote', 'triangle-accessibility-suite'); ?>
                    </a>
                </div>
            </div>
        </div>
        <?php
    }

    public function render_settings() {
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
            <form method="post" action="options.php">
                <?php
                settings_fields('triangle_accessibility_suite');
                do_settings_sections('triangle-accessibility-suite-settings');
                submit_button();
                ?>
            </form>
        </div>
        <?php
    }

    public function render_scans() {
        $scans = get_option('triangle_accessibility_suite_scans', []);
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
            <table class="wp-list-table widefat fixed striped">
                <thead>
                    <tr>
                        <th><?php _e('URL', 'triangle-accessibility-suite'); ?></th>
                        <th><?php _e('Score', 'triangle-accessibility-suite'); ?></th>
                        <th><?php _e('Issues', 'triangle-accessibility-suite'); ?></th>
                        <th><?php _e('Date', 'triangle-accessibility-suite'); ?></th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach (array_reverse($scans) as $scan): ?>
                        <tr>
                            <td><?php echo esc_url($scan['url']); ?></td>
                            <td><?php echo esc_html($scan['score']); ?></td>
                            <td><?php echo esc_html(count($scan['issues'])); ?></td>
                            <td><?php echo esc_html(human_time_diff(strtotime($scan['timestamp']))); ?> ago</td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
        <?php
    }

    public function register_rest_routes() {
        register_rest_route('triangle-accessibility-suite/v1', '/scan', [
            'methods' => 'POST',
            'callback' => [$this, 'handle_scan'],
            'permission_callback' => '__return_true',
        ]);
    }

    public function handle_scan($request) {
        $data = $request->get_json_params();

        $scans = get_option('triangle_accessibility_suite_scans', []);
        $scans[] = [
            'url' => sanitize_url($data['url']),
            'score' => intval($data['score']),
            'issues' => array_map('sanitize_text_field', $data['issues'] ?? []),
            'timestamp' => current_time('mysql'),
        ];

        // Keep only last 100 scans
        $scans = array_slice($scans, -100);
        update_option('triangle_accessibility_suite_scans', $scans);

        // Forward to Triangle API if key is set
        if (!empty($this->options['api_key'])) {
            wp_remote_post('https://triangleaccessibility.com/api/v1/suite/scan', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->options['api_key'],
                    'Content-Type' => 'application/json',
                ],
                'body' => json_encode($data),
                'timeout' => 5,
            ]);
        }

        return new WP_REST_Response(['success' => true], 200);
    }

    public function admin_notices() {
        if (empty($this->options['api_key'])) {
            ?>
            <div class="notice notice-info is-dismissible">
                <p>
                    <?php 
                    printf(
                        __('Connect your %s to unlock full dashboard features and remediation ordering.', 'triangle-accessibility-suite'),
                        '<a href="https://triangleaccessibility.com/dashboard" target="_blank">Triangle Accessibility API key</a>'
                    ); 
                    ?>
                </p>
            </div>
            <?php
        }
    }

    public function add_action_links($links) {
        $settings_link = '<a href="' . admin_url('admin.php?page=triangle-accessibility-suite-settings') . '">' . __('Settings', 'triangle-accessibility-suite') . '</a>';
        array_unshift($links, $settings_link);
        return $links;
    }
}

// Initialize
Triangle_Accessibility_Suite::get_instance();
