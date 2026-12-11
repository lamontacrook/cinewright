<?php
/**
 * Front page testimonials: quotes and video links from the `cw_testimonial` posts. Without any
 * testimonial the section is not printed. A video is a plain link to Vimeo (no iframe).
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_all    = cw_get_testimonials();
$cw_quotes = array_values(
	array_filter(
		$cw_all,
		static function ( $item ) {
			return '' !== $item['quote'];
		}
	)
);
$cw_videos = cw_testimonial_videos();
if ( ! $cw_quotes && ! $cw_videos ) {
	return;
}
?>
<section data-section="student-testimonials" class="proof" aria-labelledby="proof-title">
	<div class="wrap">
		<h2 id="proof-title" class="h-section" data-reveal><?php echo esc_html( cw_home_text( 'cw_proof_title' ) ); ?></h2>
		<div class="proof__grid">
			<?php if ( $cw_quotes ) : ?>
				<div class="quotes" data-reveal>
					<?php foreach ( $cw_quotes as $cw_i => $cw_item ) : ?>
						<figure class="quote<?php echo ( 0 === $cw_i && mb_strlen( wp_strip_all_tags( $cw_item['quote'] ) ) <= 320 ) ? ' quote--lead' : ''; ?>">
							<blockquote><?php echo $cw_item['quote']; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- wp_kses() with cw_quote_tags() in cw_get_testimonials(). ?></blockquote>
							<?php if ( '' !== $cw_item['attribution'] ) : ?>
								<figcaption class="lower-third"><cite><?php echo esc_html( $cw_item['attribution'] ); ?></cite></figcaption>
							<?php endif; ?>
						</figure>
					<?php endforeach; ?>
				</div>
			<?php endif; ?>
			<?php if ( $cw_videos ) : ?>
				<ul class="reel" data-reveal>
					<?php foreach ( $cw_videos as $cw_item ) : ?>
						<li><?php echo cw_vimeo_facade( 'https://vimeo.com/' . $cw_item['vimeo_id'], $cw_item['poster_id'], $cw_item['label'] ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></li>
					<?php endforeach; ?>
				</ul>
			<?php endif; ?>
		</div>
	</div>
</section>
