<?php
/**
 * Shared components: images, page head, closing band, video facade, placeholder.
 * Markup and class names follow docs/wp/components.md.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Responsive image from the Media Library: width, height, srcset and sizes, lazy by default.
 * Pass `priority => true` in $attr for the main image of a page (high fetch priority, eager).
 *
 * @param int    $attachment_id Attachment id.
 * @param string $size          Image size.
 * @param array  $attr          Attributes for wp_get_attachment_image(), plus `priority`.
 * @return string Markup, or '' when the attachment is not an image.
 */
function cw_img( int $attachment_id, string $size = 'large', array $attr = array() ): string {
	if ( $attachment_id <= 0 || ! wp_attachment_is_image( $attachment_id ) ) {
		return '';
	}
	$priority = ! empty( $attr['priority'] );
	unset( $attr['priority'] );
	$attr = array_merge(
		array(
			'loading'  => $priority ? 'eager' : 'lazy',
			'decoding' => 'async',
		),
		$attr
	);
	if ( $priority ) {
		$attr['fetchpriority'] = 'high';
		$attr['loading']       = 'eager';
	}
	return (string) wp_get_attachment_image( $attachment_id, $size, false, $attr );
}

/**
 * A placeholder for a fact the owner has not supplied. Same markup as cw_fact() with no value.
 *
 * @param string $type  date | place | price | capacity | copy | other.
 * @param string $label What is missing.
 */
function cw_placeholder( string $type, string $label ): string {
	return cw_fact( null, $label, $type );
}

add_filter( 'get_the_archive_title_prefix', '__return_empty_string' );

/**
 * The title for a page head when the caller gives none: the page title (also for the posts
 * page), the archive title without core's "Category:" style prefix, "Search" for search.
 */
function cw_current_title(): string {
	if ( is_home() && ! is_front_page() ) {
		$page_id = (int) get_option( 'page_for_posts' );
		return $page_id ? get_the_title( $page_id ) : get_bloginfo( 'name' );
	}
	if ( is_search() ) {
		return __( 'Search', 'cinewright' );
	}
	if ( is_singular() ) {
		return get_the_title();
	}
	if ( is_archive() ) {
		return wp_strip_all_tags( get_the_archive_title() );
	}
	return get_bloginfo( 'name' );
}

/**
 * The summary line of a list page: the query for search, the term (or author) description for an archive,
 * nothing for the blog.
 */
function cw_archive_summary(): string {
	if ( is_search() ) {
		return get_search_query( false );
	}
	if ( is_archive() ) {
		return trim( wp_strip_all_tags( get_the_archive_description() ) );
	}
	return '';
}

/**
 * Whether the post a page head describes is password protected and still locked.
 *
 * @param int $post_id Post id, or 0 for the current post.
 */
function cw_head_is_locked( int $post_id = 0 ): bool {
	if ( $post_id > 0 ) {
		return post_password_required( $post_id );
	}
	return is_singular() && post_password_required();
}

/**
 * Page head: the one h1, with an optional image, eyebrow, past label, summary and workshop facts.
 *
 * Args: title, summary, variant (type | media | split), image_id, label_past, facts_post_id, eyebrow.
 * `media` and `split` need a Media Library image; without one the head is the type variant.
 * A locked password-protected page prints no summary, past label or facts.
 *
 * @param array $args Arguments.
 */
function cw_page_head( array $args = array() ): void {
	$args    = wp_parse_args(
		$args,
		array(
			'title'         => '',
			'summary'       => '',
			'variant'       => 'type',
			'image_id'      => 0,
			'label_past'    => false,
			'facts_post_id' => 0,
			'eyebrow'       => '',
		)
	);
	$title    = '' !== trim( (string) $args['title'] ) ? (string) $args['title'] : cw_current_title();
	$facts_id = (int) $args['facts_post_id'];
	$locked   = cw_head_is_locked( $facts_id ) || cw_head_is_locked();
	$variant  = in_array( $args['variant'], array( 'media', 'split' ), true ) ? $args['variant'] : 'type';
	$image    = (int) $args['image_id'];
	// A locked page shows no image, as a locked post card shows none. Without an image the head is the type variant.
	if ( 'type' !== $variant && ( $locked || $image <= 0 || ! wp_attachment_is_image( $image ) ) ) {
		$variant = 'type';
	}
	$summary = $locked ? '' : trim( (string) $args['summary'] );
	if ( ! empty( $args['label_past'] ) && ! $locked ) {
		cw_require_css( 'workshop', 'cw_page_head (past label)' );
	}
	?>
<section data-section="page-head" class="page-head page-head--<?php echo esc_attr( $variant ); ?>" aria-labelledby="page-title">
	<?php if ( 'media' === $variant ) : ?>
		<div class="page-head__media" aria-hidden="true">
			<?php echo cw_img( $image, 'cw-hero', array( 'priority' => true, 'alt' => '', 'sizes' => '100vw' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
		</div>
		<div class="page-head__scrim" aria-hidden="true"></div>
	<?php endif; ?>
	<div class="wrap page-head__in">
		<?php if ( '' !== trim( (string) $args['eyebrow'] ) ) : ?>
			<p class="eyebrow"><?php echo esc_html( $args['eyebrow'] ); ?></p>
		<?php endif; ?>
		<h1 id="page-title"><?php echo esc_html( $title ); ?></h1>
		<?php if ( ! empty( $args['label_past'] ) && ! $locked ) : ?>
			<p class="label-past" data-section="past-label"><?php esc_html_e( 'Past workshop', 'cinewright' ); ?></p>
		<?php endif; ?>
		<?php if ( '' !== $summary ) : ?>
			<p class="summary"><?php echo esc_html( $summary ); ?></p>
		<?php endif; ?>
		<?php
		if ( $facts_id > 0 && ! $locked ) {
			get_template_part( 'template-parts/facts', null, array( 'post_id' => $facts_id ) );
		}
		?>
		<?php if ( 'split' === $variant ) : ?>
			<figure class="page-head__poster">
				<?php echo cw_img( $image, 'cw-card', array( 'priority' => true, 'alt' => '', 'sizes' => '(min-width: 1024px) 280px, 70vw' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
			</figure>
		<?php endif; ?>
	</div>
</section>
	<?php
}

/**
 * Closing band with the call-to-action pair. Renders nothing without a heading.
 *
 * Args: heading (string, required), lede (string, optional line under the heading), past (bool: "See the calendar" and Contact for a past offer).
 *
 * @param array $args Arguments.
 */
function cw_closing( array $args = array() ): void {
	$heading = isset( $args['heading'] ) ? trim( (string) $args['heading'] ) : '';
	if ( '' === $heading ) {
		return;
	}
	$lede = isset( $args['lede'] ) ? trim( (string) $args['lede'] ) : '';
	$id   = wp_unique_id( 'closing-title-' );
	?>
<section data-section="closing-cta" class="closing" aria-labelledby="<?php echo esc_attr( $id ); ?>">
	<div class="wrap closing__in" data-reveal>
		<h2 id="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $heading ); ?></h2>
		<?php if ( '' !== $lede ) : ?>
			<p class="closing__lede"><?php echo esc_html( $lede ); ?></p>
		<?php endif; ?>
		<?php
		get_template_part(
			'template-parts/cta',
			null,
			array(
				'class' => 'closing__actions',
				'past'  => ! empty( $args['past'] ),
			)
		);
		?>
	</div>
</section>
	<?php
}

/**
 * The default closing heading: the captured line from the live home page. Filterable.
 */
function cw_closing_heading(): string {
	return (string) apply_filters( 'cw_closing_heading', __( 'Make the film only you can make.', 'cinewright' ) );
}

/**
 * Splits a video URL into provider and id. Only http(s) URLs on the exact YouTube and Vimeo hosts match.
 *
 * @param string $url Video URL.
 * @return array{0:string,1:string} Provider (youtube | vimeo | '') and id.
 */
function cw_video_parts( string $url ): array {
	$parts = wp_parse_url( $url );
	if ( ! $parts || empty( $parts['host'] ) ) {
		return array( '', '' );
	}
	$host = strtolower( $parts['host'] );
	$path = $parts['path'] ?? '';
	$qs   = array();
	wp_parse_str( $parts['query'] ?? '', $qs );
	if ( in_array( $host, array( 'youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com' ), true ) ) {
		$id = '/watch' === rtrim( $path, '/' ) && isset( $qs['v'] ) && is_string( $qs['v'] ) ? $qs['v'] : '';
		if ( '' === $id && preg_match( '#^/(?:embed|shorts|live|v)/([A-Za-z0-9_-]{11})(?:/|$)#', $path, $m ) ) {
			$id = $m[1];
		}
		return preg_match( '/^[A-Za-z0-9_-]{11}$/', $id ) ? array( 'youtube', $id ) : array( '', '' );
	}
	if ( 'youtu.be' === $host && preg_match( '#^/([A-Za-z0-9_-]{11})(?:/|$)#', $path, $m ) ) {
		return array( 'youtube', $m[1] );
	}
	if ( in_array( $host, array( 'vimeo.com', 'www.vimeo.com', 'player.vimeo.com' ), true ) && preg_match( '#^/(?:video/|channels/[^/]+/|groups/[^/]+/videos/)?(\d{5,12})(?:/|$)#', $path, $m ) ) {
		return array( 'vimeo', $m[1] );
	}
	return array( '', '' );
}

/**
 * The link for a video: the facade anchor for a YouTube or Vimeo URL, a plain text link for any other
 * http(s) URL, '' for anything else. No iframe and no third-party request: the poster is a Media Library
 * image, or a palette panel with the title.
 *
 * @param string $url       Video URL.
 * @param int    $poster_id Attachment id of the poster, or 0.
 * @param string $title     Video title, shown on the panel and read out for the link.
 * @return string[] The anchor markup and the provider (youtube | vimeo | '').
 */
function cw_video_anchor( string $url, int $poster_id = 0, string $title = '' ): array {
	$href = esc_url( $url, array( 'http', 'https' ) );
	if ( '' === $href ) {
		return array( '', '' );
	}
	$title = trim( $title );
	$label = '' !== $title ? $title : __( 'Watch the video', 'cinewright' );
	list( $provider, $id ) = cw_video_parts( html_entity_decode( $href, ENT_QUOTES ) );
	if ( '' === $provider ) {
		return array( sprintf( '<a class="text-link" href="%s">%s</a>', $href, esc_html( $label ) ), '' );
	}
	cw_require_css( 'video', 'cw_video_facade' );
	$poster = cw_img( $poster_id, 'large', array( 'alt' => '', 'sizes' => '(min-width: 1024px) 880px, 100vw' ) );
	$inner  = '' !== $poster
		? $poster . '<span class="screen-reader-text">' . esc_html( $label ) . '</span>'
		: '<span class="video-facade__title">' . esc_html( $label ) . '</span>';
	$anchor = sprintf(
		'<a class="%1$s" href="%2$s" data-%3$s="%4$s">%5$s<span class="video-facade__play" aria-hidden="true"></span></a>',
		esc_attr( 'vimeo' === $provider ? 'vimeo-facade' : 'video-facade' ),
		$href,
		esc_attr( $provider ),
		esc_attr( $id ),
		$inner // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
	);
	return array( $anchor, $provider );
}

/**
 * A video as a plain link in the core embed wrapper. No iframe and no third-party request.
 * A URL that is neither YouTube nor Vimeo becomes a plain link; a non-http(s) URL gives ''.
 *
 * @param string $url       Video URL.
 * @param int    $poster_id Attachment id of the poster, or 0.
 * @param string $title     Video title, shown on the panel and read out for the link.
 */
function cw_video_facade( string $url, int $poster_id = 0, string $title = '' ): string {
	list( $anchor, $provider ) = cw_video_anchor( $url, $poster_id, $title );
	if ( '' === $provider ) {
		return $anchor;
	}
	return '<figure class="wp-block-embed is-type-video" data-section="video"><div class="wp-block-embed__wrapper">' . $anchor . '</div></figure>';
}

/**
 * Same as cw_video_facade(); kept for Vimeo call sites. The provider comes from the URL.
 *
 * @param string $url       Video URL.
 * @param int    $poster_id Attachment id of the poster, or 0.
 * @param string $title     Video title.
 */
function cw_vimeo_facade( string $url, int $poster_id = 0, string $title = '' ): string {
	return cw_video_facade( $url, $poster_id, $title );
}

add_filter( 'wp_omit_loading_attr_threshold', 'cw_omit_loading_threshold' );

/**
 * On a workshop page the page head holds the priority image, so every image in the content is lazy
 * (core would leave the first three eager). Elsewhere core's threshold stays.
 *
 * @param int $threshold Core's threshold.
 */
function cw_omit_loading_threshold( $threshold ) {
	$post = is_singular() ? get_queried_object() : null;
	return ( $post instanceof WP_Post && cw_is_workshop( $post->ID ) ) ? 0 : $threshold;
}

/**
 * Whether this is a public page request. False in the admin, during AJAX, cron and REST requests, so
 * the block editor and the classic editor keep core's embed previews.
 */
function cw_is_front_end(): bool {
	if ( is_admin() || wp_doing_ajax() || wp_doing_cron() ) {
		return false;
	}
	if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
		return false;
	}
	return ! ( function_exists( 'wp_is_serving_rest_request' ) && wp_is_serving_rest_request() );
}

// Front end only: no remote oEmbed at all. Videos from YouTube and Vimeo become the facade link; anything
// else becomes a plain link. A backstop replaces any third-party HTML an embed still returns.
add_filter( 'oembed_providers', 'cw_no_oembed_providers' );
add_filter( 'embed_oembed_discover', 'cw_no_oembed_discover' );
add_filter( 'pre_oembed_result', 'cw_pre_oembed_video', 10, 2 );
add_filter( 'embed_oembed_html', 'cw_embed_oembed_video', 10, 2 );
add_filter( 'embed_maybe_make_link', 'cw_embed_plain_link', 10, 2 );

/**
 * @param array $providers Core's providers.
 * @return array
 */
function cw_no_oembed_providers( $providers ) {
	return cw_is_front_end() ? array() : $providers;
}

/**
 * @param bool $discover Whether to look for oEmbed links in the page.
 */
function cw_no_oembed_discover( $discover ) {
	return cw_is_front_end() ? false : $discover;
}

/**
 * The link that stands in for a YouTube or Vimeo embed: the facade anchor without its figure, so it can
 * sit inside a core embed block or on a line of its own. '' for any other URL.
 *
 * @param string $url Embed URL.
 */
function cw_embed_video_link( string $url ): string {
	list( $anchor, $provider ) = cw_video_anchor( $url );
	return '' !== $provider ? $anchor : '';
}

/**
 * Answers an oEmbed request before core makes a remote one. Front end only.
 *
 * @param string|null $result Short-circuit result.
 * @param string      $url    Embed URL.
 * @return string|false|null
 */
function cw_pre_oembed_video( $result, $url ) {
	if ( ! cw_is_front_end() ) {
		return $result;
	}
	$link = cw_embed_video_link( (string) $url );
	return '' !== $link ? $link : false;
}

/**
 * A URL no provider handles stays a link: core leaves a bare URL line as unlinked text.
 *
 * @param string $output Core's output.
 * @param string $url    Embed URL.
 */
function cw_embed_plain_link( $output, $url ) {
	if ( ! cw_is_front_end() ) {
		return $output;
	}
	$href = esc_url( (string) $url, array( 'http', 'https' ) );
	return '' !== $href ? sprintf( '<a class="text-link" href="%s">%s</a>', $href, esc_html( (string) wp_parse_url( $href, PHP_URL_HOST ) ) ) : $output;
}

/**
 * Replaces oEmbed HTML on the front end: a YouTube or Vimeo URL gives the facade link (also over an iframe
 * cached in post meta); any other HTML with an iframe, script or blockquote gives a plain link to the URL.
 *
 * @param string|false $html Embed HTML.
 * @param string       $url  Embed URL.
 * @return string|false
 */
function cw_embed_oembed_video( $html, $url ) {
	if ( ! cw_is_front_end() ) {
		return $html;
	}
	$link = cw_embed_video_link( (string) $url );
	if ( '' !== $link ) {
		return $link;
	}
	if ( is_string( $html ) && preg_match( '#<(iframe|script|blockquote)\b#i', $html ) ) {
		$href = esc_url( (string) $url, array( 'http', 'https' ) );
		return '' !== $href ? sprintf( '<a class="text-link" href="%s">%s</a>', $href, esc_html( (string) wp_parse_url( $href, PHP_URL_HOST ) ) ) : '';
	}
	return $html;
}

add_filter( 'the_content', 'cw_localise_pasted_embeds', 99 );

/**
 * Front end: a raw iframe or external script pasted into the content is replaced. YouTube and Vimeo iframes
 * become the facade link; any other iframe or `script src` from another origin becomes a plain link to its
 * source, named by its host. Same-origin iframes stay. Password forms and feeds are left alone.
 *
 * @param string $html Content.
 */
function cw_localise_pasted_embeds( string $html ): string {
	if ( ! cw_is_front_end() || is_feed() || ( false === stripos( $html, '<iframe' ) && false === stripos( $html, '<script' ) ) || false !== strpos( $html, 'post-password-form' ) ) {
		return $html;
	}
	$own     = strtolower( (string) wp_parse_url( home_url(), PHP_URL_HOST ) );
	$replace = function ( array $m ) use ( $own ): string {
		if ( ! preg_match( '#\bsrc\s*=\s*(["\'])(.*?)\1#is', $m[0], $src ) ) {
			return '';
		}
		$url  = html_entity_decode( trim( $src[2] ), ENT_QUOTES );
		if ( str_starts_with( $url, '//' ) ) {
			$url = 'https:' . $url;
		}
		$host = strtolower( (string) wp_parse_url( $url, PHP_URL_HOST ) );
		if ( '' === $host && ! preg_match( '#^[a-z][a-z0-9+.-]*:#i', $url ) ) {
			return $m[0]; // Relative: same origin.
		}
		if ( $host === $own ) {
			return $m[0];
		}
		if ( '' === $host || ! preg_match( '#^https?://#i', $url ) ) {
			return '';
		}
		list( $provider, $id ) = 0 === stripos( $m[0], '<iframe' ) ? cw_video_parts( $url ) : array( '', '' );
		if ( '' !== $provider ) {
			$url = 'vimeo' === $provider ? 'https://vimeo.com/' . $id : 'https://www.youtube.com/watch?v=' . $id;
			return cw_embed_video_link( $url );
		}
		return sprintf( '<a class="text-link" href="%s">%s</a>', esc_url( $url, array( 'http', 'https' ) ), esc_html( $host ) );
	};
	$html = (string) preg_replace_callback( '#<iframe\b[^>]*>.*?</iframe\s*>|<iframe\b[^>]*/>#is', $replace, $html );
	return (string) preg_replace_callback( '#<script\b[^>]*\bsrc\s*=[^>]*>.*?</script\s*>#is', $replace, $html );
}

add_filter( 'the_content', 'cw_wrap_bare_tables', 20 );

/**
 * Classic-editor tables are bare `<table>` elements. In the main content, when no table block
 * is present, wraps each in a scrolling container so a wide table never widens the page.
 *
 * @param string $html Content.
 */
function cw_wrap_bare_tables( string $html ): string {
	if ( ! in_the_loop() || ! is_main_query() || false === stripos( $html, '<table' ) || false !== strpos( $html, 'wp-block-table' ) ) {
		return $html;
	}
	return (string) preg_replace( '#<table\b.*?</table>#is', '<div class="table-scroll">$0</div>', $html );
}
