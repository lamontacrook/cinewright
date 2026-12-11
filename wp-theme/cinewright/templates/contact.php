<?php
/**
 * Template Name: Contact
 *
 * The contact page: page head, the page's own content when it has any, the native inquiry form and
 * the closing band. The handler is inc/contact.php. A result (sent or an error) is drawn here on the
 * server, so the form works without JavaScript. A locked page shows only the head and the password form.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();

/**
 * Prints one form field's error paragraph and returns the id to point aria-describedby at.
 *
 * @param string               $field  Field key.
 * @param array<string,string> $errors Field => code.
 */
$cw_error_id = static function ( string $field, array $errors ): string {
	return isset( $errors[ $field ] ) ? 'cw-' . $field . '-error' : '';
};

while ( have_posts() ) :
	the_post();
	$cw_locked = post_password_required();
	$cw_image  = ( ! $cw_locked && has_post_thumbnail() ) ? (int) get_post_thumbnail_id() : 0;
	cw_page_head(
		array(
			'variant'  => $cw_image ? 'media' : 'type',
			'image_id' => $cw_image,
			'summary'  => has_excerpt() ? wp_strip_all_tags( get_the_excerpt() ) : '',
		)
	);
	if ( $cw_locked || '' !== trim( (string) get_the_content() ) ) :
		?>
	<section data-section="body" class="body">
		<div class="wrap">
			<div class="entry-content">
				<?php the_content(); ?>
			</div>
		</div>
	</section>
		<?php
	endif;
	if ( $cw_locked ) {
		continue;
	}
	$cw_state    = cw_contact_state();
	$cw_messages = cw_contact_messages();
	$cw_values   = $cw_state['values'];
	$cw_errors   = $cw_state['errors'];
	$cw_titles   = cw_contact_workshop_titles();
	$cw_cta      = cw_primary_cta();
	$cw_fields   = array(
		'name'     => '#cw-name',
		'email'    => '#cw-email',
		'workshop' => '#cw-workshop',
		'message'  => '#cw-message',
	);
	?>
	<section data-section="inquiry-form" class="body" aria-labelledby="form-title">
		<div class="wrap">
			<div id="contact-form" class="contact">
				<h2 class="form-title" id="form-title"><?php esc_html_e( 'Send me an inquiry', 'cinewright' ); ?></h2>
				<?php if ( 'sent' === $cw_state['view'] ) : ?>
					<div class="notice" role="status" aria-live="polite">
						<p class="notice__title"><?php esc_html_e( 'Message sent.', 'cinewright' ); ?></p>
						<p><?php esc_html_e( 'Thank you for your interest.', 'cinewright' ); ?></p>
					</div>
				<?php else : ?>
					<?php if ( 'error' === $cw_state['view'] ) : ?>
						<div class="notice notice--error" role="alert">
							<p class="notice__title"><?php echo esc_html( $cw_messages[ $cw_state['code'] ] ); ?></p>
							<?php if ( $cw_errors ) : ?>
								<ul>
									<?php foreach ( $cw_errors as $cw_field => $cw_code ) : ?>
										<li><a href="<?php echo esc_attr( $cw_fields[ $cw_field ] ); ?>"><?php echo esc_html( $cw_messages[ $cw_code ] ); ?></a></li>
									<?php endforeach; ?>
								</ul>
							<?php endif; ?>
							<?php if ( 'mail' === $cw_state['code'] ) : ?>
								<p><a class="text-link" href="<?php echo esc_url( $cw_cta['url'], cw_cta_protocols() ); ?>"><?php echo esc_html( $cw_cta['label'] ); ?></a></p>
							<?php endif; ?>
						</div>
					<?php endif; ?>
					<div class="form-card">
						<form class="contact-form" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
							<input type="hidden" name="action" value="cw_contact">
							<?php wp_nonce_field( 'cw_contact', 'cw_contact_nonce', false ); ?>
							<input type="hidden" name="cw_ts" value="<?php echo esc_attr( cw_contact_ts() ); ?>">
							<input type="hidden" name="cw_page" value="<?php echo esc_attr( (string) get_the_ID() ); ?>">
							<div class="field">
								<label for="cw-name"><?php esc_html_e( 'Name', 'cinewright' ); ?> <span class="opt"><?php esc_html_e( '(required)', 'cinewright' ); ?></span></label>
								<input type="text" id="cw-name" name="cw_name" autocomplete="name" maxlength="100" required value="<?php echo esc_attr( $cw_values['name'] ); ?>"<?php echo isset( $cw_errors['name'] ) ? ' aria-invalid="true" aria-describedby="cw-name-error"' : ''; ?>>
								<?php if ( isset( $cw_errors['name'] ) ) : ?>
									<p class="field-error" id="cw-name-error"><?php echo esc_html( $cw_messages[ $cw_errors['name'] ] ); ?></p>
								<?php endif; ?>
							</div>
							<div class="field">
								<label for="cw-email"><?php esc_html_e( 'Email', 'cinewright' ); ?> <span class="opt"><?php esc_html_e( '(required)', 'cinewright' ); ?></span></label>
								<input type="email" id="cw-email" name="cw_email" autocomplete="email" inputmode="email" required value="<?php echo esc_attr( $cw_values['email'] ); ?>"<?php echo isset( $cw_errors['email'] ) ? ' aria-invalid="true" aria-describedby="cw-email-error"' : ''; ?>>
								<?php if ( isset( $cw_errors['email'] ) ) : ?>
									<p class="field-error" id="cw-email-error"><?php echo esc_html( $cw_messages[ $cw_errors['email'] ] ); ?></p>
								<?php endif; ?>
							</div>
							<?php if ( $cw_titles ) : ?>
								<div class="field">
									<label for="cw-workshop"><?php esc_html_e( 'Workshop', 'cinewright' ); ?> <span class="opt"><?php esc_html_e( '(optional)', 'cinewright' ); ?></span></label>
									<select id="cw-workshop" name="cw_workshop" autocomplete="off"<?php echo isset( $cw_errors['workshop'] ) ? ' aria-invalid="true" aria-describedby="cw-workshop-error"' : ''; ?>>
										<option value=""><?php esc_html_e( 'Not sure yet', 'cinewright' ); ?></option>
										<?php foreach ( $cw_titles as $cw_title ) : ?>
											<option value="<?php echo esc_attr( $cw_title ); ?>"<?php selected( $cw_values['workshop'], $cw_title ); ?>><?php echo esc_html( $cw_title ); ?></option>
										<?php endforeach; ?>
									</select>
									<?php if ( isset( $cw_errors['workshop'] ) ) : ?>
										<p class="field-error" id="cw-workshop-error"><?php echo esc_html( $cw_messages[ $cw_errors['workshop'] ] ); ?></p>
									<?php endif; ?>
								</div>
							<?php endif; ?>
							<div class="field">
								<label for="cw-message"><?php esc_html_e( 'Message', 'cinewright' ); ?> <span class="opt"><?php esc_html_e( '(required)', 'cinewright' ); ?></span></label>
								<textarea id="cw-message" name="cw_message" rows="6" autocomplete="off" maxlength="5000" required<?php echo isset( $cw_errors['message'] ) ? ' aria-invalid="true" aria-describedby="cw-message-error"' : ''; ?>><?php echo esc_textarea( $cw_values['message'] ); ?></textarea>
								<?php if ( isset( $cw_errors['message'] ) ) : ?>
									<p class="field-error" id="cw-message-error"><?php echo esc_html( $cw_messages[ $cw_errors['message'] ] ); ?></p>
								<?php endif; ?>
							</div>
							<div class="hp" aria-hidden="true">
								<label for="cw-website"><?php esc_html_e( 'Leave this field empty', 'cinewright' ); ?></label>
								<input type="text" id="cw-website" name="cw_website" tabindex="-1" autocomplete="off">
							</div>
							<button type="submit"><?php esc_html_e( 'Send', 'cinewright' ); ?></button>
						</form>
					</div>
				<?php endif; ?>
			</div>
		</div>
	</section>
	<section data-section="closing-cta" class="closing" aria-labelledby="contact-closing-title">
		<div class="wrap closing__in">
			<h2 id="contact-closing-title"><?php echo esc_html( cw_closing_heading() ); ?></h2>
			<div class="closing__actions">
				<a class="btn btn--lg" href="<?php echo esc_url( $cw_cta['url'], cw_cta_protocols() ); ?>"><?php echo esc_html( $cw_cta['label'] ); ?></a>
			</div>
		</div>
	</section>
	<?php
endwhile;

get_footer();
