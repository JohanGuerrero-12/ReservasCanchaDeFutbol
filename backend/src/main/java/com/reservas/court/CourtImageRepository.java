package com.reservas.court;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CourtImageRepository extends JpaRepository<CourtImage, Long> {

    List<CourtImage> findByCanchaIdOrderByEsPrincipalDescOrdenAscIdAsc(Long canchaId);

    @Modifying
    @Query("UPDATE CourtImage ci SET ci.esPrincipal = false WHERE ci.canchaId = :canchaId")
    void clearPrincipalForCourt(@Param("canchaId") Long canchaId);
}
