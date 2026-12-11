<?php
/**
 * Student testimonials: a post type with no public URLs. The quote is the post content, the video
 * poster is the featured image, and two meta fields hold the attribution and the Vimeo id.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Priority 5 (before the default 10) so the post type exists for anything that flushes rewrite rules on init.
add_action( 'init', 'cw_register_testimonials', 5 );

/**
 * Registers the `cw_testimonial` post type and its meta.
 */
function cw_register_testimonials(): void {
	register_post_type(
		'cw_testimonial',
		array(
			'labels'              => array(
				'name'               => __( 'Testimonials', 'cinewright' ),
				'singular_name'      => __( 'Testimonial', 'cinewright' ),
				'add_new_item'       => __( 'Add testimonial', 'cinewright' ),
				'edit_item'          => __( 'Edit testimonial', 'cinewright' ),
				'new_item'           => __( 'New testimonial', 'cinewright' ),
				'all_items'          => __( 'All testimonials', 'cinewright' ),
				'search_items'       => __( 'Search testimonials', 'cinewright' ),
				'not_found'          => __( 'No testimonials found.', 'cinewright' ),
				'featured_image'     => __( 'Video poster', 'cinewright' ),
				'set_featured_image' => __( 'Set video poster', 'cinewright' ),
			),
			'description'         => __( 'Quotes and videos from students, shown on the front page.', 'cinewright' ),
			'public'              => false,
			'publicly_queryable'  => false,
			'exclude_from_search' => true,
			'show_ui'             => true,
			'show_in_menu'        => true,
			'show_in_nav_menus'   => false,
			'show_in_rest'        => false,
			'has_archive'         => false,
			'rewrite'             => false,
			'query_var'           => false,
			'menu_position'       => 21,
			'menu_icon'           => 'dashicons-format-quote',
			'supports'            => array( 'title', 'editor', 'thumbnail', 'page-attributes' ),
		)
	);
	$meta = array(
		'_cw_attribution' => 'sanitize_text_field',
		'_cw_vimeo_id'    => 'cw_sanitize_vimeo_id',
	);
	foreach ( $meta as $key => $callback ) {
		register_post_meta(
			'cw_testimonial',
			$key,
			array(
				'type'              => 'string',
				'single'            => true,
				'default'           => '',
				'show_in_rest'      => false,
				'sanitize_callback' => $callback,
				'auth_callback'     => static function ( $allowed, $meta_key, $post_id ) {
					return current_user_can( 'edit_post', (int) $post_id );
				},
			)
		);
	}
}

/**
 * Sanitizes a Vimeo id: digits only, 5 to 12 of them. A vimeo.com link is reduced to its id; a link
 * to anywhere else, or a value with too few digits, gives ''.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_vimeo_id( $value ): string {
	$value = is_scalar( $value ) ? trim( (string) $value ) : '';
	if ( preg_match( '#^https?://#i', $value ) ) {
		list( $provider, $id ) = cw_video_parts( $value );
		return 'vimeo' === $provider ? $id : '';
	}
	$digits = preg_replace( '/\D/', '', $value );
	return preg_match( '/^\d{5,12}$/', (string) $digits ) ? (string) $digits : '';
}

add_action( 'add_meta_boxes_cw_testimonial', 'cw_add_testimonial_meta_box' );

/**
 * Adds the "Testimonial details" box to the editor.
 */
function cw_add_testimonial_meta_box(): void {
	add_meta_box( 'cw_testimonial_details', __( 'Testimonial details', 'cinewright' ), 'cw_testimonial_meta_box', 'cw_testimonial', 'normal', 'high' );
}

/**
 * Prints the meta box fields.
 *
 * @param WP_Post $post Testimonial being edited.
 */
function cw_testimonial_meta_box( WP_Post $post ): void {
	wp_nonce_field( 'cw_save_testimonial_' . $post->ID, 'cw_testimonial_nonce' );
	$attribution = get_post_meta( $post->ID, '_cw_attribution', true );
	$vimeo       = get_post_meta( $post->ID, '_cw_vimeo_id', true );
	$video_date  = cw_sanitize_date( get_post_meta( $post->ID, '_cw_video_date', true ) );
	echo '<p class="description">' . esc_html__( 'The quote is the text above. The video poster is the featured image.', 'cinewright' ) . '</p>';
	echo '<p><label for="cw_attribution"><strong>' . esc_html__( 'Attribution', 'cinewright' ) . '</strong></label><br>';
	printf( '<input type="text" class="widefat" id="cw_attribution" name="_cw_attribution" value="%s"></p>', esc_attr( is_scalar( $attribution ) ? (string) $attribution : '' ) );
	echo '<p><label for="cw_vimeo_id"><strong>' . esc_html__( 'Vimeo video id', 'cinewright' ) . '</strong></label><br>';
	printf( '<input type="text" class="regular-text" id="cw_vimeo_id" name="_cw_vimeo_id" value="%s" inputmode="numeric" pattern="[0-9]*"></p>', esc_attr( is_scalar( $vimeo ) ? (string) $vimeo : '' ) );
	echo '<p class="description">' . esc_html__( 'Digits only, as in vimeo.com/699437002. Leave empty for a quote without a video.', 'cinewright' ) . '</p>';
	echo '<p><label for="cw_video_date"><strong>' . esc_html__( 'Video date', 'cinewright' ) . '</strong></label><br>';
	printf( '<input type="date" class="regular-text" id="cw_video_date" name="_cw_video_date" value="%s"></p>', esc_attr( $video_date ) );
	echo '<p class="description">' . esc_html__( 'Needed for video structured data. It must be the real upload or recording date; leave it empty if you do not know it.', 'cinewright' ) . '</p>';
}

add_action( 'save_post_cw_testimonial', 'cw_save_testimonial_meta' );

/**
 * Saves the meta box. Needs the box's nonce and edit permission; empty values delete the row.
 *
 * @param int $post_id Testimonial id.
 */
function cw_save_testimonial_meta( int $post_id ): void {
	if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_revision( $post_id ) ) {
		return;
	}
	$nonce = isset( $_POST['cw_testimonial_nonce'] ) ? sanitize_text_field( wp_unslash( $_POST['cw_testimonial_nonce'] ) ) : '';
	if ( '' === $nonce || ! wp_verify_nonce( $nonce, 'cw_save_testimonial_' . $post_id ) || ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}
	$fields = array(
		'_cw_attribution' => 'sanitize_text_field',
		'_cw_vimeo_id'    => 'cw_sanitize_vimeo_id',
		'_cw_video_date'  => 'cw_sanitize_date',
	);
	foreach ( $fields as $key => $callback ) {
		if ( ! isset( $_POST[ $key ] ) ) {
			continue;
		}
		$value = call_user_func( $callback, sanitize_text_field( wp_unslash( $_POST[ $key ] ) ) );
		if ( '' === $value ) {
			delete_post_meta( $post_id, $key );
		} else {
			update_post_meta( $post_id, $key, $value );
		}
	}
}

/**
 * Tags allowed in a quote: inline text formatting and links, never images, embeds or scripts.
 *
 * @return array<string, array<string, bool>>
 */
function cw_quote_tags(): array {
	return array(
		'p'      => array(),
		'br'     => array(),
		'em'     => array(),
		'strong' => array(),
		'a'      => array(
			'href' => true,
			'rel'  => true,
		),
	);
}

/**
 * Published testimonials, in menu order then newest first, up to six. Password-protected ones are left out.
 *
 * Each item: id, quote (safe HTML, '' when the post has no text), attribution, label (attribution or
 * title), vimeo_id ('' when none) and poster_id (featured image id, or 0).
 *
 * @return array<int, array{id: int, quote: string, attribution: string, label: string, vimeo_id: string, poster_id: int}>
 */
function cw_get_testimonials(): array {
	static $items = null;
	if ( null !== $items ) {
		return $items;
	}
	$posts = get_posts(
		array(
			'post_type'        => 'cw_testimonial',
			'post_status'      => 'publish',
			'has_password'     => false,
			'posts_per_page'   => 6,
			'orderby'          => array(
				'menu_order' => 'ASC',
				'date'       => 'DESC',
			),
			'suppress_filters' => false,
		)
	);
	$items = array();
	foreach ( $posts as $post ) {
		$text        = trim( (string) $post->post_content );
		$attribution = get_post_meta( $post->ID, '_cw_attribution', true );
		$attribution = is_scalar( $attribution ) ? trim( (string) $attribution ) : '';
		$vimeo       = cw_sanitize_vimeo_id( get_post_meta( $post->ID, '_cw_vimeo_id', true ) );
		$items[]     = array(
			'id'          => (int) $post->ID,
			'quote'       => '' === $text ? '' : trim( wp_kses( wpautop( $text ), cw_quote_tags() ) ),
			'attribution' => $attribution,
			'label'       => '' !== $attribution ? $attribution : get_the_title( $post ),
			'vimeo_id'    => $vimeo,
			'poster_id'   => (int) get_post_thumbnail_id( $post ),
		);
	}
	return $items;
}

/**
 * Testimonials that have a video.
 *
 * @return array<int, array{id: int, quote: string, attribution: string, label: string, vimeo_id: string, poster_id: int}>
 */
function cw_testimonial_videos(): array {
	return array_values(
		array_filter(
			cw_get_testimonials(),
			static function ( $item ) {
				return '' !== $item['vimeo_id'];
			}
		)
	);
}
