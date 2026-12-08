package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.response.CompetitionResponse;
import com.laviab.backend.service.customer.CompetitionService;
import com.laviab.backend.security.JwtAuthenticationFilter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CompetitionController.class)
@AutoConfigureMockMvc(addFilters = false)
class CompetitionControllerWebMvcTest {
    @Autowired MockMvc mockMvc;
    @MockitoBean CompetitionService competitionService;
    @MockitoBean JwtAuthenticationFilter jwtAuthenticationFilter;

    @Test
    void getUpcomingCompetitionsUsesUpcomingService() throws Exception {
        CompetitionResponse response = new CompetitionResponse();
        response.setId(7L);
        response.setName("Runway");
        when(competitionService.getUpcomingCompetitions()).thenReturn(List.of(response));

        mockMvc.perform(get("/api/competitions").param("status", "UPCOMING"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(7))
                .andExpect(jsonPath("$[0].name").value("Runway"));

        verify(competitionService).getUpcomingCompetitions();
        verify(competitionService, never()).getAllCompetitions();
    }
}
