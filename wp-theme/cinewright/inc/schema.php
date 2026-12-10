<?php
/**
 * Structured data: one JSON-LD graph in the head.
 *
 * A node or property is printed only when its source value is real and non-empty. Nothing here is
 * invented: no placeholder slot, default date or guessed address ever reaches the graph. When an SEO
 * plugin that prints its own schema is active, the theme prints only what the plugin does not know:
 * the workshop Event and the testimonial VideoObjects.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'init', 'cw_register_video_date_meta' );

/**
 * Registers `_cw_video_date` on testimonials: the day the video was put online (Y-m-d). There is no
 * meta box for it yet; the importer or a later task fills it in. Without it no VideoObject is printed,
 * because schema.org requires an upload date and the real one is not known.
 */
function cw_register_video_date_meta(): void {
	register_post_meta(
		'cw_testimonial',
		'_cw_video_date',
		array(
			'type'              => 'string',
			'single'            => true,
			'default'           => '',
			'show_in_rest'      => false,
			'sanitize_callback' => 'cw_sanitize_date',
			'auth_callback'     => static function ( $allowed, $meta_key, $post_id ) {
				return current_user_can( 'edit_post', (int) $post_id );
			},
		)
	);
}

if ( ! function_exists( 'cw_seo_plugin_active' ) ) {
	/**
	 * Whether an SEO plugin that prints its own schema graph is active: Yoast SEO, Rank Math, All in One SEO,
	 * SEOPress, or anything that returns true from the `cw_seo_plugin_active` filter.
	 */
	function cw_seo_plugin_active(): bool {
		$active = defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' ) || defined( 'AIOSEO_VERSION' ) || defined( 'SEOPRESS_VERSION' ) || class_exists( 'RankMath', false );
		return (bool) apply_filters( 'cw_seo_plugin_active', $active );
	}
}

/**
 * Plain text for a schema value: tags removed, entities decoded, white space collapsed.
 *
 * @param mixed $value Raw value.
 */
function cw_schema_text( $value ): string {
	$value = is_scalar( $value ) ? (string) $value : '';
	$value = html_entity_decode( wp_strip_all_tags( $value ), ENT_QUOTES, 'UTF-8' );
	return trim( (string) preg_replace( '/\s+/u', ' ', $value ) );
}

/**
 * Removes null, empty (or blank) strings and empty arrays, recursively. Lists stay lists.
 *
 * @param mixed $value Any JSON-ready value.
 * @return mixed
 */
function cw_schema_prune( $value ) {
	if ( is_string( $value ) ) {
		return '' === trim( $value ) ? null : $value;
	}
	if ( ! is_array( $value ) ) {
		return $value;
	}
	$is_list = array_values( $value ) === $value;
	$out     = array();
	foreach ( $value as $key => $item ) {
		$item = cw_schema_prune( $item );
		if ( null === $item || array() === $item ) {
			continue;
		}
		$out[ $key ] = $item;
	}
	return $is_list ? array_values( $out ) : $out;
}

/**
 * The home URL with a trailing slash; the base of the global @ids.
 */
function cw_schema_home(): string {
	return trailingslashit( home_url() );
}

/**
 * A reference to a node by @id.
 *
 * @param string $id Node @id.
 * @return array{'@id': string}
 */
function cw_schema_ref( string $id ): array {
	return array( '@id' => $id );
}

/**
 * The site's logo URL: the custom logo when one is set, else the bundled logo.
 */
function cw_schema_logo(): string {
	$id = (int) get_theme_mod( 'custom_logo' );
	if ( $id > 0 ) {
		$url = wp_get_attachment_image_url( $id, 'full' );
		if ( $url ) {
			return $url;
		}
	}
	return get_theme_file_uri( 'assets/img/logo.webp' );
}

/**
 * The Organization node.
 *
 * @return array<string,mixed>
 */
function cw_schema_organization(): array {
	$org    = cw_org();
	$home   = cw_schema_home();
	$social = array();
	foreach ( array( $org['instagram'], $org['facebook'] ) as $link ) {
		$link = esc_url_raw( trim( $link ) );
		if ( '' !== $link ) {
			$social[] = $link;
		}
	}
	return array(
		'@type'        => 'Organization',
		'@id'          => $home . '#org',
		'name'         => cw_schema_text( $org['name'] ),
		'url'          => $home,
		'logo'         => cw_schema_logo(),
		'sameAs'       => $social,
		'founder'      => ( $org['founder_is_founder'] && '' !== cw_schema_text( $org['founder'] ) ) ? cw_schema_ref( $home . '#founder' ) : null,
		'foundingDate' => $org['founding_year'] > 0 ? (string) $org['founding_year'] : null,
	);
}

/**
 * The founder Person node, or an empty array when no founder name is set.
 *
 * @return array<string,mixed>
 */
function cw_schema_person(): array {
	$org  = cw_org();
	$name = cw_schema_text( $org['founder'] );
	if ( '' === $name ) {
		return array();
	}
	$url = esc_url_raw( trim( $org['founder_url'] ) );
	return array(
		'@type'  => 'Person',
		'@id'    => cw_schema_home() . '#founder',
		'name'        => $name,
		'sameAs'      => '' !== $url ? array( $url ) : array(),
		// He leads the organisation's workshops (captured). "Founder" is only claimed when the owner says so.
		'affiliation' => $org['founder_is_founder'] ? null : cw_schema_ref( cw_schema_home() . '#org' ),
	);
}

/**
 * The WebSite node. No SearchAction: site search is not something this site promotes.
 *
 * @return array<string,mixed>
 */
function cw_schema_website(): array {
	$home = cw_schema_home();
	$name = cw_schema_text( get_bloginfo( 'name' ) );
	$org  = cw_org();
	return array(
		'@type'       => 'WebSite',
		'@id'         => $home . '#site',
		'url'         => $home,
		'name'        => '' !== $name ? $name : cw_schema_text( $org['name'] ),
		'inLanguage'  => get_bloginfo( 'language' ),
		'publisher'   => cw_schema_ref( $home . '#org' ),
	);
}

/**
 * An image as an ImageObject, or null when the attachment has no file.
 *
 * @param int $attachment_id Attachment id.
 * @return ?array<string,mixed>
 */
function cw_schema_image( int $attachment_id ): ?array {
	if ( $attachment_id <= 0 ) {
		return null;
	}
	$src = wp_get_attachment_image_src( $attachment_id, 'full' );
	if ( ! $src || empty( $src[0] ) ) {
		return null;
	}
	return array(
		'@type'  => 'ImageObject',
		'url'    => $src[0],
		'width'  => (int) $src[1] > 0 ? (int) $src[1] : null,
		'height' => (int) $src[2] > 0 ? (int) $src[2] : null,
	);
}

/**
 * The page's name: the raw title of a post, never the "Protected:" prefix or texturized quotes.
 *
 * @param WP_Post $post Post.
 */
function cw_schema_post_title( WP_Post $post ): string {
	return cw_schema_text( $post->post_title );
}

/**
 * Builds a BreadcrumbList. Every item but the last carries its URL.
 *
 * @param string                              $page_url Canonical URL of the current page.
 * @param array<int,array{name:string,url:string}> $trail Items after Home, current page last.
 * @return array<string,mixed>
 */
function cw_schema_breadcrumb( string $page_url, array $trail ): array {
	$items = array(
		array(
			'@type'    => 'ListItem',
			'position' => 1,
			'name'     => __( 'Home', 'cinewright' ),
			'item'     => cw_schema_home(),
		),
	);
	$last = count( $trail ) - 1;
	foreach ( $trail as $i => $crumb ) {
		if ( '' === $crumb['name'] ) {
			continue;
		}
		$items[] = array(
			'@type'    => 'ListItem',
			'position' => count( $items ) + 1,
			'name'     => $crumb['name'],
			'item'     => $i < $last && '' !== $crumb['url'] ? $crumb['url'] : null,
		);
	}
	return array(
		'@type'           => 'BreadcrumbList',
		'@id'             => $page_url . '#breadcrumb',
		'itemListElement' => $items,
	);
}

/**
 * The breadcrumb trail for a singular post: published ancestors (parent first), then the post.
 *
 * @param WP_Post $post Post.
 * @return array<int,array{name:string,url:string}>
 */
function cw_schema_post_trail( WP_Post $post ): array {
	$trail     = array();
	$ancestors = array_reverse( get_post_ancestors( $post ) );
	if ( ! $ancestors && 'post' === $post->post_type ) {
		$blog = (int) get_option( 'page_for_posts' );
		if ( $blog > 0 && (int) get_option( 'page_on_front' ) !== $blog ) {
			$ancestors = array( $blog );
		}
	}
	foreach ( $ancestors as $ancestor_id ) {
		$ancestor = get_post( $ancestor_id );
		if ( $ancestor instanceof WP_Post && 'publish' === $ancestor->post_status && ! post_password_required( $ancestor ) ) {
			$trail[] = array(
				'name' => cw_schema_post_title( $ancestor ),
				'url'  => (string) get_permalink( $ancestor ),
			);
		}
	}
	$trail[] = array(
		'name' => cw_schema_post_title( $post ),
		'url'  => (string) get_permalink( $post ),
	);
	return $trail;
}

/**
 * The Event for a workshop, or an empty array. An Event needs a start date and a place, both real.
 * A workshop that is past needs real past dates: a past workshop whose stored dates lie in the future
 * contradicts itself, so it prints no Event. The end date is left out when it is missing or before the
 * start. Price, capacity, summary and image are added only when set. Availability and attendance mode
 * are unknown and never printed.
 *
 * @param WP_Post $post Workshop page.
 * @return array<string,mixed>
 */
function cw_schema_event( WP_Post $post ): array {
	if ( 'page' !== $post->post_type || 'publish' !== $post->post_status || post_password_required( $post ) || ! cw_is_workshop( $post->ID ) ) {
		return array();
	}
	$facts = cw_workshop_facts( $post->ID );
	$start = cw_sanitize_date( $facts['start'] );
	$place = cw_schema_text( $facts['place'] );
	if ( '' === $start || '' === $place ) {
		return array();
	}
	$end = cw_sanitize_date( $facts['end'] );
	if ( '' !== $end && $end < $start ) {
		$end = '';
	}
	if ( 'past' === $facts['status'] && ( '' !== $end ? $end : $start ) >= wp_date( 'Y-m-d' ) ) {
		return array();
	}
	$url    = (string) get_permalink( $post );
	$offers = null;
	// A price needs a currency the owner actually chose: the stored row must exist and be allow-listed.
	$stored = get_post_meta( $post->ID, '_cw_currency', true );
	if ( null !== $facts['price'] && '' !== $facts['price'] && metadata_exists( 'post', $post->ID, '_cw_currency' ) && is_string( $stored ) && in_array( $stored, cw_currencies(), true ) ) {
		$offers = array(
			'@type'         => 'Offer',
			'price'         => (string) $facts['price'],
			'priceCurrency' => $facts['currency'],
			'url'           => $url,
		);
	}
	$capacity = null !== $facts['capacity'] ? (int) $facts['capacity'] : 0;
	$thumb    = (int) get_post_thumbnail_id( $post );
	return array(
		'@type'                   => 'Event',
		'@id'                     => $url . '#event',
		'name'                    => cw_schema_post_title( $post ),
		'url'                     => $url,
		'description'             => null !== $facts['summary'] ? cw_schema_text( $facts['summary'] ) : null,
		'startDate'               => $start,
		'endDate'                 => $end,
		'eventStatus'             => 'https://schema.org/EventScheduled',
		'location'                => array(
			'@type' => 'Place',
			'name'  => $place,
		),
		'organizer'               => cw_seo_plugin_active()
			? array(
				'@type' => 'Organization',
				'name'  => cw_schema_text( cw_org()['name'] ),
				'url'   => cw_schema_home(),
			)
			: cw_schema_ref( cw_schema_home() . '#org' ),
		'image'                   => $thumb > 0 ? ( wp_get_attachment_image_url( $thumb, 'full' ) ?: null ) : null,
		'offers'                  => $offers,
		'maximumAttendeeCapacity' => $capacity > 0 ? $capacity : null,
	);
}

/**
 * VideoObject nodes for the testimonials shown on the front page. A video needs a poster, a title, a
 * Vimeo id and a stored, non-future upload date (`_cw_video_date`).
 *
 * @param string $page_url URL of the page that shows them.
 * @return array<int,array<string,mixed>>
 */
function cw_schema_videos( string $page_url ): array {
	$nodes = array();
	$today = wp_date( 'Y-m-d' );
	foreach ( cw_testimonial_videos() as $item ) {
		$title  = cw_schema_text( get_post_field( 'post_title', $item['id'] ) );
		$poster = $item['poster_id'] > 0 ? wp_get_attachment_image_url( $item['poster_id'], 'full' ) : false;
		$date   = cw_sanitize_date( get_post_meta( $item['id'], '_cw_video_date', true ) );
		if ( '' === $title || ! $poster || '' === $date || $date > $today || '' === $item['vimeo_id'] ) {
			continue;
		}
		$quote   = cw_schema_text( $item['quote'] );
		$nodes[] = array(
			'@type'        => 'VideoObject',
			'@id'          => $page_url . '#video-' . $item['vimeo_id'],
			'name'         => $title,
			'description'  => '' !== $quote ? wp_trim_words( $quote, 55 ) : null,
			'thumbnailUrl' => $poster,
			'uploadDate'   => $date,
			'embedUrl'     => 'https://player.vimeo.com/video/' . $item['vimeo_id'],
		);
	}
	return $nodes;
}

/**
 * The canonical URL and the CollectionPage name for an archive or the posts page, or null for
 * requests that are neither.
 *
 * @return ?array{url:string,name:string}
 */
function cw_schema_collection(): ?array {
	$url = '';
	if ( is_home() ) {
		$blog = (int) get_option( 'page_for_posts' );
		$url  = $blog > 0 ? (string) get_permalink( $blog ) : home_url( '/' );
	} elseif ( is_category() || is_tag() || is_tax() ) {
		$term = get_queried_object();
		$link = $term instanceof WP_Term ? get_term_link( $term ) : '';
		$url  = is_string( $link ) ? $link : '';
	} elseif ( is_author() ) {
		$url = get_author_posts_url( (int) get_queried_object_id() );
	} elseif ( is_post_type_archive() ) {
		$type = get_queried_object();
		$link = $type instanceof WP_Post_Type ? get_post_type_archive_link( $type->name ) : false;
		$url  = $link ? $link : '';
	} elseif ( is_day() ) {
		$url = get_day_link( (int) get_query_var( 'year' ), (int) get_query_var( 'monthnum' ), (int) get_query_var( 'day' ) );
	} elseif ( is_month() ) {
		$url = get_month_link( (int) get_query_var( 'year' ), (int) get_query_var( 'monthnum' ) );
	} elseif ( is_year() ) {
		$url = get_year_link( (int) get_query_var( 'year' ) );
	} else {
		return null;
	}
	if ( '' === $url ) {
		return null;
	}
	if ( is_home() ) {
		$name = single_post_title( '', false );
	} elseif ( is_category() || is_tag() || is_tax() ) {
		$name = single_term_title( '', false );
	} elseif ( is_author() ) {
		$name = (string) get_the_author_meta( 'display_name', (int) get_queried_object_id() );
	} elseif ( is_post_type_archive() ) {
		$name = post_type_archive_title( '', false );
	} else {
		$name = get_the_archive_title(); // Date archives: "Month: December 2026" style prefix is acceptable.
	}
	$name = cw_schema_text( $name );
	return array(
		'url'  => $url,
		'name' => $name,
	);
}

/**
 * The page-level nodes for the current request, as a list.
 *
 * @return array<int,array<string,mixed>>
 */
function cw_schema_page_nodes(): array {
	$home = cw_schema_home();
	$lang = get_bloginfo( 'language' );
	$site = cw_schema_ref( $home . '#site' );

	$post = is_singular() ? get_queried_object() : null;
	if ( $post instanceof WP_Post ) {
		$front     = is_front_page();
		$url       = $front ? $home : (string) get_permalink( $post );
		if ( '' === $url ) {
			return array();
		}
		$protected = post_password_required( $post );
		$event     = $front ? array() : cw_schema_event( $post );
		$videos    = ( $front && ! $protected ) ? cw_schema_videos( $url ) : array();
		$image     = ! $protected ? cw_schema_image( (int) get_post_thumbnail_id( $post ) ) : null;
		$page      = array(
			'@type'               => 'WebPage',
			'@id'                 => $url . '#webpage',
			'url'                 => $url,
			'name'                => cw_schema_post_title( $post ),
			'isPartOf'            => $site,
			'about'               => $front ? cw_schema_ref( $home . '#org' ) : null,
			'inLanguage'          => $lang,
			'dateModified'        => get_post_modified_time( 'c', true, $post ) ?: null,
			'primaryImageOfPage'  => $image,
			'breadcrumb'          => $front ? null : cw_schema_ref( $url . '#breadcrumb' ),
			'mainEntity'          => $event ? cw_schema_ref( $event['@id'] ) : null,
			'video'               => array_map(
				static function ( $video ) {
					return cw_schema_ref( $video['@id'] );
				},
				$videos
			),
		);
		$nodes     = array( $page );
		if ( ! $front ) {
			$nodes[] = cw_schema_breadcrumb( $url, cw_schema_post_trail( $post ) );
		}
		if ( $event ) {
			$nodes[] = $event;
		}
		return array_merge( $nodes, $videos );
	}

	if ( is_front_page() ) { // Latest posts on the front page.
		return array(
			array(
				'@type'      => 'WebPage',
				'@id'        => $home . '#webpage',
				'url'        => $home,
				'name'       => cw_schema_text( get_bloginfo( 'name' ) ),
				'isPartOf'   => $site,
				'about'      => cw_schema_ref( $home . '#org' ),
				'inLanguage' => $lang,
			),
		);
	}

	$collection = cw_schema_collection();
	if ( null === $collection ) {
		return array();
	}
	$url = $collection['url'];
	return array(
		array(
			'@type'      => 'CollectionPage',
			'@id'        => $url . '#webpage',
			'url'        => $url,
			'name'       => $collection['name'],
			'isPartOf'   => $site,
			'inLanguage' => $lang,
			'breadcrumb' => cw_schema_ref( $url . '#breadcrumb' ),
		),
		cw_schema_breadcrumb( $url, array( array( 'name' => $collection['name'], 'url' => $url ) ) ),
	);
}

/**
 * The structured data graph for the current request: a list of nodes, filtered by `cw_schema_graph`,
 * with empty values removed. Empty when there is nothing to print.
 *
 * With an SEO plugin active (see cw_seo_plugin_active()) only the nodes the plugin does not print are
 * returned: the workshop Event and the testimonial VideoObjects.
 *
 * @return array<int,array<string,mixed>>
 */
function cw_schema_graph(): array {
	$page = array();
	if ( cw_seo_plugin_active() ) {
		$queried = is_singular() ? get_queried_object() : null;
		if ( ! is_front_page() && ! ( $queried instanceof WP_Post && cw_is_workshop( $queried->ID ) ) ) {
			return array();
		}
	}
	if ( ! is_404() && ! is_search() ) {
		$page = cw_schema_page_nodes();
	}
	if ( cw_seo_plugin_active() ) {
		$graph = array_values(
			array_filter(
				$page,
				static function ( $node ) {
					return in_array( $node['@type'] ?? '', array( 'Event', 'VideoObject' ), true );
				}
			)
		);
	} else {
		$graph = array_merge( array( cw_schema_organization(), cw_schema_person(), cw_schema_website() ), $page );
	}
	$graph = apply_filters( 'cw_schema_graph', $graph );
	$graph = is_array( $graph ) ? cw_schema_prune( array_values( $graph ) ) : array();
	return is_array( $graph ) ? $graph : array();
}

add_action( 'wp_head', 'cw_print_schema', 20 );

/**
 * Prints the graph as the one JSON-LD script. Public page requests only: nothing in the admin, feeds,
 * REST responses, AJAX or embeds.
 */
function cw_print_schema(): void {
	if ( ! cw_is_front_end() || is_feed() || is_embed() ) {
		return;
	}
	$graph = cw_schema_graph();
	if ( ! $graph ) {
		return;
	}
	$json = wp_json_encode(
		array(
			'@context' => 'https://schema.org',
			'@graph'   => $graph,
		),
		JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_UNESCAPED_UNICODE
	);
	if ( is_string( $json ) ) {
		echo '<script type="application/ld+json">' . $json . "</script>\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON with < and > hex-escaped.
	}
}
