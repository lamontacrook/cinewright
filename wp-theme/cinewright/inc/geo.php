<?php
/**
 * Generative-engine facts: /llms.txt, the AI-crawler rules in robots.txt, and the sitemap rules.
 *
 * /llms.txt follows the llmstxt.org convention (a Markdown file: title, a one-paragraph summary,
 * then lists of links with notes). It is built only from content the site already publishes:
 * captured home copy, page descriptions (cw_meta_description()) and workshop facts that are set.
 * Never a placeholder, never a made-up value. It works without a template, before permalinks are
 * flushed, and in a subdirectory install.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const CW_LLMS_TRANSIENT = 'cw_llms_txt';

/**
 * Whether a request path is /llms.txt at the site's root, with a subdirectory install respected.
 * The query string does not matter; a trailing slash, other case or another path does.
 *
 * @param string $request_uri The request URI, such as /blog/llms.txt?x=1.
 * @param string $home_url    The home URL, such as https://example.com/blog.
 */
function cw_llms_is_request( string $request_uri, string $home_url ): bool {
	$path = (string) wp_parse_url( $request_uri, PHP_URL_PATH );
	$home = trim( (string) wp_parse_url( $home_url, PHP_URL_PATH ), '/' );
	return $path === '/' . ( '' === $home ? '' : $home . '/' ) . 'llms.txt';
}

/**
 * Registers the rewrite rule and query variable for /llms.txt.
 */
function cw_llms_add_rewrite(): void {
	add_rewrite_rule( '^llms\.txt$', 'index.php?cw_llms=1', 'top' );
}
add_action( 'init', 'cw_llms_add_rewrite', 5 );

add_filter(
	'query_vars',
	static function ( $vars ) {
		$vars[] = 'cw_llms';
		return $vars;
	}
);

add_action(
	'after_switch_theme',
	static function () {
		cw_llms_add_rewrite();
		flush_rewrite_rules( false );
		delete_transient( CW_LLMS_TRANSIENT );
	}
);

/**
 * Sends /llms.txt and stops. Runs when the rewrite rule matched, and also on the request path alone,
 * so the file works straight after the theme is uploaded and before permalinks are flushed.
 *
 * @param WP $wp The WordPress environment.
 */
function cw_llms_maybe_serve( $wp ): void {
	$method = isset( $_SERVER['REQUEST_METHOD'] ) ? sanitize_key( wp_unslash( $_SERVER['REQUEST_METHOD'] ) ) : 'get';
	if ( ! in_array( $method, array( 'get', 'head' ), true ) ) {
		return;
	}
	$uri     = isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- only parsed for its path.
	$matched = ! empty( $wp->query_vars['cw_llms'] ) || cw_llms_is_request( (string) $uri, home_url() );
	if ( ! $matched ) {
		return;
	}
	// A site that discourages search engines (a staging site) does not publish the file: WordPress answers 404.
	if ( (int) get_option( 'blog_public' ) < 1 ) {
		$wp->query_vars = array( 'error' => '404' ); // The rewrite rule alone would show the home page.
		return;
	}
	$body = (string) apply_filters( 'cw_llms_txt', cw_llms_body() );
	status_header( 200 );
	header( 'Content-Type: text/plain; charset=utf-8' );
	header( 'X-Content-Type-Options: nosniff' );
	if ( 'head' !== $method ) {
		echo $body; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- plain text, not HTML.
	}
	exit;
}
add_action( 'parse_request', 'cw_llms_maybe_serve' );

/**
 * The cached /llms.txt body; built on a miss. Cleared by cw_llms_clear(), and after six hours so
 * that a workshop whose date has passed moves to the past list.
 */
function cw_llms_body(): string {
	$key    = md5( home_url() . '|' . (string) get_option( 'permalink_structure' ) );
	$cached = get_transient( CW_LLMS_TRANSIENT );
	// The body holds absolute URLs: a body built for another home URL or permalink structure (a copy
	// moved from staging to production) is rebuilt.
	if ( is_array( $cached ) && isset( $cached['key'], $cached['body'] ) && $cached['key'] === $key && is_string( $cached['body'] ) && '' !== $cached['body'] ) {
		return $cached['body'];
	}
	$body = cw_llms_build();
	set_transient(
		CW_LLMS_TRANSIENT,
		array(
			'key'  => $key,
			'body' => $body,
		),
		6 * HOUR_IN_SECONDS
	);
	return $body;
}

/**
 * Clears the cached /llms.txt body.
 */
function cw_llms_clear(): void {
	delete_transient( CW_LLMS_TRANSIENT );
}

foreach ( array( 'save_post', 'deleted_post', 'trashed_post', 'untrashed_post', 'customize_save_after' ) as $cw_hook ) {
	add_action( $cw_hook, 'cw_llms_clear' );
}
foreach ( array( 'update_option_theme_mods_', 'add_option_theme_mods_' ) as $cw_hook ) {
	add_action( $cw_hook . get_option( 'stylesheet' ), 'cw_llms_clear' );
}
foreach ( array( 'blogname', 'blogdescription', 'home', 'siteurl', 'permalink_structure', 'page_on_front', 'show_on_front', 'page_for_posts' ) as $cw_hook ) {
	add_action( 'update_option_' . $cw_hook, 'cw_llms_clear' );
}
foreach ( array( 'added_post_meta', 'updated_post_meta', 'deleted_post_meta' ) as $cw_hook ) {
	add_action(
		$cw_hook,
		static function ( $meta_id, $post_id, $meta_key ) {
			$keys = array( '_wp_page_template', '_yoast_wpseo_meta-robots-noindex', 'rank_math_robots', '_seopress_robots_index' );
			if ( is_string( $meta_key ) && ( 0 === strpos( $meta_key, '_cw_' ) || in_array( $meta_key, $keys, true ) ) ) {
				cw_llms_clear();
			}
		},
		10,
		3
	);
}
unset( $cw_hook );

/**
 * One line of text for the file: tags removed, white space collapsed.
 *
 * @param mixed $value Text or markup.
 */
function cw_llms_line( $value ): string {
	return cw_seo_plain( $value );
}

/**
 * A Markdown link for a post: `[Title](URL)`, and `: description` when it has one.
 *
 * @param string $title       Plain title.
 * @param string $url         Absolute URL.
 * @param string $description Plain description, or ''.
 */
function cw_llms_link( string $title, string $url, string $description ): string {
	$title = str_replace( array( '\\', '[', ']' ), array( '\\\\', '\[', '\]' ), $title );
	$url   = str_replace( array( ' ', '(', ')' ), array( '%20', '%28', '%29' ), $url );
	return '- [' . $title . '](' . $url . ')' . ( '' !== $description ? ': ' . $description : '' );
}

/**
 * Whether a post may be listed: published, not password-protected, not marked noindex. The
 * `cw_llms_include_post` filter can change the answer.
 *
 * @param WP_Post $post Post.
 */
function cw_llms_include( WP_Post $post ): bool {
	$ok = 'publish' === $post->post_status && '' === (string) $post->post_password && ! cw_post_is_noindex( $post->ID );
	return (bool) apply_filters( 'cw_llms_include_post', $ok, $post );
}

/**
 * The list line for a workshop: link and summary, then the facts that are set, as nested items.
 * Dates, place, price and group size use the same formatters as the page. An empty fact has no line.
 *
 * @param WP_Post $post Workshop page.
 * @return string[] Lines.
 */
function cw_llms_workshop( WP_Post $post ): array {
	$lines = array( cw_llms_link( cw_llms_line( $post->post_title ), (string) get_permalink( $post ), cw_meta_description( $post->ID ) ) );
	$facts = cw_workshop_facts( $post->ID );
	$rows  = array(
		'Dates'      => cw_format_date_range( $facts['start'], $facts['end'] ),
		'Place'      => $facts['place'],
		'Price'      => cw_format_price( $facts['price'], $facts['currency'] ),
		'Group size' => cw_format_capacity( $facts['capacity'] ),
	);
	foreach ( $rows as $label => $value ) {
		$value = cw_llms_line( $value );
		if ( '' !== $value ) {
			$lines[] = '  - ' . $label . ': ' . $value;
		}
	}
	return $lines;
}

/**
 * The text number printed on the site, when the main call to action is a text-message link.
 */
function cw_llms_sms_number(): string {
	$url = cw_primary_cta()['url'];
	if ( 0 !== stripos( $url, 'sms:' ) ) {
		return '';
	}
	$parts  = preg_split( '/[?;&]/', substr( $url, 4 ) );
	$number = ltrim( trim( (string) ( $parts[0] ?? '' ) ), '/' );
	return preg_match( '/^\+?[0-9][0-9 ().-]{4,}$/', $number ) ? $number : '';
}

/**
 * Builds the /llms.txt body.
 */
function cw_llms_build(): string {
	$org  = cw_org();
	$name = cw_seo_plain( get_bloginfo( 'name' ) );
	$name = '' !== $name ? $name : cw_seo_plain( $org['name'] );
	$home = trailingslashit( home_url() );

	$front_id = 'page' === get_option( 'show_on_front' ) ? (int) get_option( 'page_on_front' ) : 0;
	$front    = $front_id > 0 ? get_post( $front_id ) : null;
	$seen     = array();
	if ( $front instanceof WP_Post ) {
		$seen[ $front->ID ] = true;
	}

	$out     = array( '# ' . $name, '' );
	$summary = cw_seo_plain( cw_home_text( 'cw_hero_standfirst' ) );
	if ( '' !== $summary ) {
		$out[] = '> ' . $summary;
		$out[] = '';
	}

	// Workshops, upcoming then past.
	foreach ( array(
		'Workshops'      => 'upcoming',
		'Past workshops' => 'past',
	) as $heading => $status ) {
		$lines = array();
		foreach ( cw_get_workshops( $status ) as $post ) {
			if ( isset( $seen[ $post->ID ] ) || ! cw_llms_include( $post ) ) {
				continue;
			}
			$seen[ $post->ID ] = true;
			$lines             = array_merge( $lines, cw_llms_workshop( $post ) );
		}
		if ( $lines ) {
			$out[] = '## ' . $heading;
			$out[] = '';
			$out   = array_merge( $out, $lines, array( '' ) );
		}
	}

	// Pages and posts: the home page first, once, then other pages, then posts.
	$lines = array();
	if ( $front instanceof WP_Post ) {
		if ( cw_llms_include( $front ) ) {
			$lines[] = cw_llms_link( cw_llms_line( $front->post_title ), $home, cw_meta_description( $front->ID ) );
		}
	} else {
		$lines[] = cw_llms_link( $name, $home, cw_meta_description( 0 ) );
	}
	$max = max( 1, (int) apply_filters( 'cw_llms_max_items', 200 ) );
	foreach ( array(
		array(
			'post_type' => 'page',
			'orderby'   => array(
				'menu_order' => 'ASC',
				'title'      => 'ASC',
			),
		),
		array(
			'post_type' => 'post',
			'orderby'   => array( 'date' => 'DESC' ),
		),
	) as $query ) {
		$posts = get_posts(
			array_merge(
				$query,
				array(
					'post_status'    => 'publish',
					'has_password'   => false,
					'posts_per_page' => $max,
				)
			)
		);
		foreach ( $posts as $post ) {
			if ( isset( $seen[ $post->ID ] ) || ! cw_llms_include( $post ) ) {
				continue;
			}
			$seen[ $post->ID ] = true;
			$lines[]           = cw_llms_link( cw_llms_line( $post->post_title ), (string) get_permalink( $post ), cw_meta_description( $post->ID ) );
		}
	}
	if ( $lines ) {
		$out[] = '## Pages';
		$out[] = '';
		$out   = array_merge( $out, $lines, array( '' ) );
	}

	// Contact.
	$out[]   = '## Contact';
	$out[]   = '';
	$out[]   = '- Organisation: ' . cw_llms_line( $org['name'] );
	$out[]   = '- Website: ' . $home;
	$contact = get_page_by_path( 'contact' );
	$url     = '';
	if ( $contact instanceof WP_Post && cw_llms_include( $contact ) ) {
		$url = (string) get_permalink( $contact );
	} elseif ( preg_match( '#^https?://#i', cw_secondary_cta()['url'] ) ) {
		$url = cw_secondary_cta()['url'];
	}
	if ( '' !== $url ) {
		$out[] = '- Contact page: ' . $url;
	}
	$sms = cw_llms_sms_number();
	if ( '' !== $sms ) {
		$out[] = '- Text message: ' . $sms;
	}

	return implode( "\n", $out ) . "\n";
}

/**
 * User agents that get an explicit Allow group in robots.txt.
 *
 * @return string[]
 */
function cw_robots_bots(): array {
	return (array) apply_filters(
		'cw_robots_bots',
		array(
			'GPTBot',
			'OAI-SearchBot',
			'ChatGPT-User',
			'ClaudeBot',
			'Claude-SearchBot',
			'Claude-User',
			'PerplexityBot',
			'Perplexity-User',
			'Google-Extended',
			'Applebot-Extended',
			'CCBot',
		)
	);
}

/**
 * robots.txt: core's rules stay; each AI crawler gets its own `Allow: /` group, unless the output
 * already has a group for it. One Sitemap line: core's wp-sitemap.xml when sitemaps are on and no
 * other sitemap line exists, never a second one. Nothing is added when the site discourages search
 * engines. A physical robots.txt file in the web root bypasses all of this.
 *
 * @param string     $output Core's output.
 * @param string|int $public The blog_public option.
 */
function cw_robots_txt( $output, $public ): string {
	$output = (string) $output;
	if ( (int) $public < 1 ) {
		return $output;
	}
	$rest = array();
	$maps = array();
	foreach ( (array) preg_split( '/\R/', trim( $output ) ) as $line ) {
		if ( preg_match( '/^\s*Sitemap\s*:/i', $line ) ) {
			$maps[] = trim( $line );
		} else {
			$rest[] = $line;
		}
	}
	$text = rtrim( implode( "\n", $rest ) );
	foreach ( cw_robots_bots() as $bot ) {
		if ( preg_match( '/^\s*User-agent\s*:\s*' . preg_quote( $bot, '/' ) . '\s*$/im', $text ) ) {
			continue;
		}
		// A crawler with its own group ignores the `*` group, so the group repeats core's admin rules.
		$text .= "\n\nUser-agent: " . $bot . "\nAllow: /\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php";
	}
	// With an SEO plugin its own sitemap line is the one: core's wp-sitemap.xml line goes.
	if ( cw_seo_plugin_active() ) {
		$maps = array_filter(
			$maps,
			static function ( $line ) {
				return ! preg_match( '#wp-sitemap\.xml|[?&]sitemap=index#i', $line );
			}
		);
	}
	$maps = array_values( array_unique( $maps ) );
	if ( ! $maps && ! cw_seo_plugin_active() && function_exists( 'wp_sitemaps_get_server' ) && wp_sitemaps_get_server()->sitemaps_enabled() ) {
		$maps[] = 'Sitemap: ' . ( function_exists( 'get_sitemap_url' ) ? get_sitemap_url( 'index' ) : home_url( '/wp-sitemap.xml' ) );
	}
	return $text . ( $maps ? "\n\n" . implode( "\n", $maps ) : '' ) . "\n";
}
add_filter( 'robots_txt', 'cw_robots_txt', 10, 2 );

/**
 * Sitemap: no users sitemap (author names and URLs are not content), and no password-protected posts.
 * Testimonials are a non-public post type, so core never lists them.
 */
add_filter(
	'wp_sitemaps_add_provider',
	static function ( $provider, $name ) {
		return 'users' === $name ? false : $provider;
	},
	10,
	2
);
add_filter(
	'wp_sitemaps_posts_query_args',
	static function ( $args ) {
		$args['has_password'] = false;
		return $args;
	}
);
