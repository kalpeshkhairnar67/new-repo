package com.laviab.backend.websocket.config;

import com.laviab.backend.security.JwtService;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Component;

@Component
public class SupportWebSocketAuthInterceptor implements ChannelInterceptor {
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    public SupportWebSocketAuthInterceptor(JwtService jwtService, UserDetailsService userDetailsService) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor != null && org.springframework.messaging.simp.stomp.StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authorization = accessor.getFirstNativeHeader("Authorization");
            if (authorization == null || !authorization.startsWith("Bearer ")) {
                throw new org.springframework.messaging.MessageDeliveryException("Missing WebSocket bearer token");
            }
            String token = authorization.substring(7);
            String email = jwtService.extractUsername(token);
            UserDetails details = userDetailsService.loadUserByUsername(email);
            if (!details.isEnabled() || !jwtService.isTokenValid(token, details)) {
                throw new org.springframework.messaging.MessageDeliveryException("Invalid WebSocket token");
            }
            accessor.setUser(new UsernamePasswordAuthenticationToken(details.getUsername(), null, details.getAuthorities()));
        }
        return message;
    }
}
