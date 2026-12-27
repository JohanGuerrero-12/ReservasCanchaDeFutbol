package com.reservas.notification;

import com.reservas.common.exception.BusinessException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    public static final String BRAND_NAME = "Canchas Sinteticas Olé Niza | Futbol";

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String mailUsername;
    private final String mailFrom;

    public EmailService(
        ObjectProvider<JavaMailSender> mailSenderProvider,
        @Value("${spring.mail.host:}") String mailHost,
        @Value("${spring.mail.username:}") String mailUsername,
        @Value("${app.mail.from:}") String mailFrom
    ) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.mailHost = mailHost;
        this.mailUsername = mailUsername;
        this.mailFrom = mailFrom;
    }

    public boolean isConfigured() {
        return mailSender != null
            && mailHost != null && !mailHost.isBlank()
            && mailUsername != null && !mailUsername.isBlank();
    }

    public void sendPasswordResetEmail(String toEmail, String resetUrl, int expirationMinutes) {
        if (!isConfigured()) {
            throw new BusinessException(
                "El servicio de correo electrónico (SMTP) no está configurado. Contacta al administrador."
            );
        }

        String fromAddress = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom : mailUsername;
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress);
            helper.setTo(toEmail);
            helper.setSubject("Recuperación de contraseña - " + BRAND_NAME);
            helper.setText(buildPasswordResetHtml(resetUrl, expirationMinutes), true);
            mailSender.send(message);
        } catch (MailException | MessagingException ex) {
            log.error("Fallo al enviar correo de recuperación SMTP hacia {}", toEmail, ex);
            throw new BusinessException(
                "No fue posible enviar el correo de recuperación en este momento. Verifica la configuración SMTP."
            );
        }
    }

    private String buildPasswordResetHtml(String resetUrl, int expirationMinutes) {
        return """
            <!DOCTYPE html>
            <html lang="es">
            <head><meta charset="UTF-8"></head>
            <body style="margin:0;padding:0;background-color:#F3F3F3;font-family:Arial,Helvetica,sans-serif;color:#171717;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
                <tr>
                  <td align="center">
                    <table width="100%%" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E5E5E5;border-radius:12px;overflow:hidden;">
                      <tr>
                        <td style="background-color:#000000;padding:24px;text-align:center;">
                          <div style="display:inline-block;border:2px solid #FFFFFF;padding:6px 14px;font-size:24px;font-weight:900;color:#FFFFFF;letter-spacing:2px;margin-bottom:8px;">J</div>
                          <div style="color:#FFFFFF;font-size:18px;font-weight:700;letter-spacing:0.5px;">%s</div>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:32px 28px;">
                          <h2 style="margin:0 0 12px 0;font-size:20px;color:#000000;">Restablecer contraseña</h2>
                          <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#525252;">
                            Recibimos una solicitud para restablecer la contraseña de tu cuenta. Haz clic en el siguiente botón para crear una nueva contraseña:
                          </p>
                          <div style="text-align:center;margin:28px 0;">
                            <a href="%s" style="display:inline-block;background-color:#000000;color:#FFFFFF;text-decoration:none;padding:14px 28px;border-radius:8px;font-size:14px;font-weight:700;">
                              Restablecer contraseña
                            </a>
                          </div>
                          <p style="margin:0 0 12px 0;font-size:13px;color:#171717;font-weight:600;">
                            Este enlace expirará en %d minutos y es de un solo uso.
                          </p>
                          <p style="margin:0;font-size:12px;line-height:1.5;color:#525252;">
                            Si no solicitaste este cambio, puedes ignorar este correo de forma segura. Tu contraseña actual no será modificada.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.formatted(BRAND_NAME, resetUrl, expirationMinutes);
    }
}
