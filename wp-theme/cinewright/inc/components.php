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

/**
 * The title for a page head when the caller gives none.
 */
function cw_current_title(): string {
	if ( is_singular() ) {
		return get_the_title();
	}
	if ( is_archive() ) {
		return wp_strip_all_tags( get_the_archive_title() );
	}
	return get_bloginfo( 'name' );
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
	$title   = '' !== trim( (string) $args['title'] ) ? (string) $args['title'] : cw_current_title();
	$variant = in_array( $args['variant'], array( 'media', 'split' ), true ) ? $args['variant'] : 'type';
	$image   = (int) $args['image_id'];
	$img_ok  = $image > 0 && wp_attachment_is_image( $image );
	if ( 'type' !== $variant && ! $img_ok ) {
		$variant = 'type';
	}
	$facts_id = (int) $args['facts_post_id'];
	$locked   = cw_head_is_locked( $facts_id ) || cw_head_is_locked();
	$summary  = $locked ? '' : trim( (string) $args['summary'] );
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
 * Args: heading (string, required), past (bool: "See the calendar" and Contact for a past offer).
 *
 * @param array $args Arguments.
 */
function cw_closing( array $args = array() ): void {
	$heading = isset( $args['heading'] ) ? trim( (string) $args['heading'] ) : '';
	if ( '' === $heading ) {
		return;
	}
	?>
<section data-section="closing-cta" class="closing" aria-labelledby="closing-title">
	<div class="wrap closing__in">
		<h2 id="closing-title"><?php echo esc_html( $heading ); ?></h2>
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
		$id = '/watch' === rtrim( $path, '/' ) && isset( $qs['v'] ) ? (string) $qs['v'] : '';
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
 * A video as a plain link in the core embed wrapper. No iframe and no third-party request:
 * the poster is a Media Library image, or a palette panel with the title. Works without JavaScript.
 * A URL that is neither YouTube nor Vimeo becomes a plain link; a non-http(s) URL gives ''.
 *
 * @param string $url       Video URL.
 * @param int    $poster_id Attachment id of the poster, or 0.
 * @param string $title     Video title, shown on the panel and read out for the link.
 */
function cw_video_facade( string $url, int $poster_id = 0, string $title = '' ): string {
	$href = esc_url( $url, array( 'http', 'https' ) );
	if ( '' === $href ) {
		return '';
	}
	$title = trim( $title );
	$label = '' !== $title ? $title : __( 'Watch the video', 'cinewright' );
	list( $provider, $id ) = cw_video_parts( trim( $url ) );
	if ( '' === $provider ) {
		return sprintf( '<a class="text-link" href="%s">%s</a>', $href, esc_html( $label ) );
	}
	$poster = cw_img( $poster_id, 'large', array( 'alt' => '', 'sizes' => '(min-width: 1024px) 880px, 100vw' ) );
	$class  = 'vimeo' === $provider ? 'vimeo-facade' : 'video-facade';
	$inner  = '' !== $poster
		? $poster . '<span class="screen-reader-text">' . esc_html( $label ) . '</span>'
		: '<span class="video-facade__title">' . esc_html( $label ) . '</span>';
	return sprintf(
		'<figure class="wp-block-embed is-type-video" data-section="video"><div class="wp-block-embed__wrapper"><a class="%1$s" href="%2$s" data-%3$s="%4$s">%5$s<span class="video-facade__play" aria-hidden="true"></span></a></div></figure>',
		esc_attr( $class ),
		$href,
		esc_attr( $provider ),
		esc_attr( $id ),
		$inner // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
	);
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
