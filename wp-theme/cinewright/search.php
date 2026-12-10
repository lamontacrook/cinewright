<?php
/**
 * Search results: "Search" with the query as the summary, a search form, and posts and pages as post cards.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
cw_page_head( array( 'summary' => cw_archive_summary() ) );
get_template_part( 'template-parts/post-list', null, array( 'search' => true ) );
get_footer();
