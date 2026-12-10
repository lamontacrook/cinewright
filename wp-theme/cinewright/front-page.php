<?php
/**
 * Front page: hero, first-timer panels, upcoming workshops, testimonials, stats, closing band.
 * The page's own content is not printed; everything comes from the Customizer, the workshop pages
 * and the testimonial posts. CSS is chosen in cw_home_css() (inc/home.php).
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();

foreach ( array( 'hero', 'first-timer', 'workshops', 'proof', 'stats', 'closing' ) as $cw_part ) {
	get_template_part( 'template-parts/home/' . $cw_part );
}

get_footer();
