package com.laviab.backend.service.notification;

import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.exception.BusinessException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

/** Sends real emails over SMTP. Active only when app.mail.enabled=true. */
@Service
@ConditionalOnProperty(name = "app.mail.enabled", havingValue = "true")
public class EmailNotificationService implements NotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);

    private final JavaMailSender mailSender;
    private final String from;
    private final String fromName;
    private final long codeTtlMinutes;
    private final String adminPanelUrl;

    public EmailNotificationService(
            JavaMailSender mailSender,
            @Value("${app.mail.from:}") String from,
            @Value("${spring.mail.username:}") String smtpUser,
            @Value("${app.mail.from-name:Laviab.ae}") String fromName,
            @Value("${app.verification.code-ttl-minutes:10}") long codeTtlMinutes,
            @Value("${app.admin-panel-url:http://localhost:8081}") String adminPanelUrl
    ) {
        this.mailSender = mailSender;
        this.from = (from == null || from.isBlank()) ? smtpUser : from;
        this.fromName = fromName;
        this.codeTtlMinutes = codeTtlMinutes;
        this.adminPanelUrl = adminPanelUrl;

        if (this.from == null || this.from.isBlank()) {
            log.warn("app.mail.enabled=true but no sender address is set. "
                    + "Fill spring.mail.username and spring.mail.password in local.properties");
        }
    }

    @Override
    public void sendVerificationCode(BusinessApplication a, String code) {
        String name = HtmlUtils.htmlEscape(a.getName());
        String text = "Hello " + a.getName() + ",\n\n"
                + "Your Laviab.ae verification code is: " + code + "\n\n"
                + "It is valid for " + codeTtlMinutes + " minutes. "
                + "Do not share this code with anyone.\n\n"
                + "If you did not start a registration, you can ignore this email.\n\n"
                + "- Team Laviab.ae";
        String html = wrap("Verify your email",
                "<p>Hello " + name + ",</p>"
                        + "<p>Use this code to finish your registration on Laviab.ae:</p>"
                        + "<p style=\"font-size:30px;letter-spacing:8px;font-weight:700;margin:18px 0\">" + code + "</p>"
                        + "<p>The code is valid for " + codeTtlMinutes + " minutes. Do not share it with anyone.</p>"
                        + "<p style=\"color:#666\">If you did not start a registration, you can ignore this email.</p>");

        try {
            send(a.getEmail(), "Your Laviab.ae verification code", text, html);
        } catch (MailException | MessagingException | UnsupportedEncodingException e) {
            // The code itself is never logged here.
            log.error("Could not send verification email to {}: {}", a.getEmail(), e.getMessage());
            throw new BusinessException(HttpStatus.SERVICE_UNAVAILABLE,
                    "We could not send the verification email. Please try again in a moment.");
        }
    }

    @Override
    public void sendApplicationApproved(BusinessApplication a) {
        String text = "Hello " + a.getName() + ",\n\n"
                + "Your business account on Laviab.ae has been approved. You can now log in with this email address.\n\n"
                + "- Team Laviab.ae";
        String html = wrap("Your account is approved",
                "<p>Hello " + HtmlUtils.htmlEscape(a.getName()) + ",</p>"
                        + "<p>Your business account on Laviab.ae has been <b>approved</b>. "
                        + "You can now log in with this email address.</p>");
        sendQuietly(a, "Your Laviab.ae account is approved", text, html);
    }

    @Override
    public void sendApplicationRejected(BusinessApplication a) {
        String reason = a.getRejectionReason() == null ? "" : a.getRejectionReason();
        String text = "Hello " + a.getName() + ",\n\n"
                + "We could not approve your business application.\n"
                + (reason.isBlank() ? "" : "Reason: " + reason + "\n")
                + "\nYou are welcome to register again with the correct details.\n\n"
                + "- Team Laviab.ae";
        String html = wrap("Application update",
                "<p>Hello " + HtmlUtils.htmlEscape(a.getName()) + ",</p>"
                        + "<p>We could not approve your business application.</p>"
                        + (reason.isBlank() ? "" : "<p><b>Reason:</b> " + HtmlUtils.htmlEscape(reason) + "</p>")
                        + "<p>You are welcome to register again with the correct details.</p>");
        sendQuietly(a, "Update on your Laviab.ae application", text, html);
    }

    @Override
    public void sendCompetitionConfirmation(CompetitionConfirmation confirmation) {
        String name = confirmation.applicantName() == null ? "" : confirmation.applicantName();
        String comp = confirmation.competitionName() == null ? "the competition" : confirmation.competitionName();
        String text = "Hello " + name + ",\n\n"
                + "Your payment is confirmed and you are registered for " + comp + ".\n\n"
                + "Registration no: " + confirmation.registrationNo() + "\n"
                + "Amount paid: Rs " + confirmation.amount() + "\n"
                + "Payment ID: " + confirmation.paymentId() + "\n\n"
                + "Please keep this email for your records.\n\n"
                + "- Team Laviab.ae";
        String html = wrap("Registration confirmed",
                "<p>Hello " + HtmlUtils.htmlEscape(name) + ",</p>"
                        + "<p>Your payment is confirmed and you are registered for <b>"
                        + HtmlUtils.htmlEscape(comp) + "</b>.</p>"
                        + "<p>Registration no: <b>" + HtmlUtils.htmlEscape(confirmation.registrationNo()) + "</b><br>"
                        + "Amount paid: <b>Rs " + confirmation.amount() + "</b><br>"
                        + "Payment ID: " + HtmlUtils.htmlEscape(String.valueOf(confirmation.paymentId())) + "</p>"
                        + "<p style=\"color:#666\">Please keep this email for your records.</p>");
        try {
            send(confirmation.email(), "Your Laviab.ae registration " + confirmation.registrationNo() + " is confirmed", text, html);
        } catch (MailException | MessagingException | UnsupportedEncodingException e) {
            log.warn("Could not send competition confirmation to {}: {}", confirmation.email(), e.getMessage());
        }
    }

    /** Tells a new admin how to sign in. Creating the account must not fail if the email cannot be sent. */
    @Override
    public void sendAdminCreated(String name, String email, String password) {
        String safeName = name == null ? "" : name;
        String text = "Hello " + safeName + ",\n\n"
                + "An admin account has been created for you on Luviab.ae.\n\n"
                + "Sign in at: " + adminPanelUrl + "\n"
                + "Username (email): " + email + "\n"
                + "Password: " + password + "\n\n"
                + "Please sign in and change your password right away.\n\n"
                + "- Team Luviab.ae";
        String html = wrap("Your admin account is ready",
                "<p>Hello " + HtmlUtils.htmlEscape(safeName) + ",</p>"
                        + "<p>An admin account has been created for you on Luviab.ae.</p>"
                        + "<p>Sign in at: <a href=\"" + HtmlUtils.htmlEscape(adminPanelUrl) + "\">"
                        + HtmlUtils.htmlEscape(adminPanelUrl) + "</a><br>"
                        + "Username (email): <b>" + HtmlUtils.htmlEscape(email) + "</b><br>"
                        + "Password: <b>" + HtmlUtils.htmlEscape(password) + "</b></p>"
                        + "<p style=\"color:#666\">Please sign in and change your password right away.</p>");
        try {
            send(email, "Your Luviab.ae admin account", text, html);
        } catch (MailException | MessagingException | UnsupportedEncodingException e) {
            log.warn("Could not send admin account email to {}: {}", email, e.getMessage());
        }
    }

    /** Approve/reject must not fail just because an email could not be sent. */
    private void sendQuietly(BusinessApplication a, String subject, String text, String html) {
        try {
            send(a.getEmail(), subject, text, html);
        } catch (MailException | MessagingException | UnsupportedEncodingException e) {
            log.warn("Could not send '{}' email to {}: {}", subject, a.getEmail(), e.getMessage());
        }
    }

    private void send(String to, String subject, String text, String html)
            throws MessagingException, UnsupportedEncodingException {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
        helper.setFrom(from, fromName);
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(text, html);
        mailSender.send(message);
    }

    private String wrap(String title, String body) {
        return "<div style=\"font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;"
                + "padding:24px;border:1px solid #eee;border-radius:12px;color:#222\">"
                + "<h2 style=\"margin-top:0;color:#b0235b\">Laviab.ae</h2>"
                + "<h3 style=\"margin:0 0 12px\">" + title + "</h3>"
                + body
                + "<p style=\"margin-top:24px;color:#666\">- Team Laviab.ae</p></div>";
    }
}
