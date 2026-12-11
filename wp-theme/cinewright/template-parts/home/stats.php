<?php
/**
 * Front page stats: up to six counters from the `cw_stats` theme mod. An empty value omits the section.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_stats = cw_stats();
if ( ! $cw_stats ) {
	return;
}
$cw_heading = cw_home_text( 'cw_stats_title' );
?>
<section data-section="tom-since-2002" class="stats"<?php echo '' !== $cw_heading ? ' aria-labelledby="stats-title"' : ''; ?>>
	<div class="wrap stats__in">
		<?php if ( '' !== $cw_heading ) : ?>
			<h2 id="stats-title" class="h-section" data-reveal><?php echo esc_html( $cw_heading ); ?></h2>
		<?php endif; ?>
		<ul class="stats__row list-plain">
			<?php foreach ( $cw_stats as $cw_stat ) : ?>
				<li class="stat" data-reveal><span class="stat__n"><?php echo esc_html( $cw_stat['value'] ); ?></span><span class="stat__l"><?php echo esc_html( $cw_stat['label'] ); ?></span></li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
