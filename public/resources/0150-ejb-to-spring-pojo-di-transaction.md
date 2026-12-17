---
title: EJB에서 Spring으로 무엇이 달라졌는가
description: >-
  EJB가 해결하려던 기업용 애플리케이션의 문제와 EJB 2.x가 복잡해진 이유를 살펴본다. Spring이 POJO, 의존성 주입, AOP로 같은 문제를 어떻게 단순하게 풀었는지 코드와 트랜잭션 규칙으로 비교한다.
publishedAt: '2026-12-02'
updatedAt: '2026-12-02'
tags:
  - Spring
  - Spring Framework
  - EJB
  - Jakarta EE
  - 트랜잭션
status: published
reviewedAt: '2026-12-02'
sources:
  - 'https://docs.oracle.com/javaee/1.4/tutorial/doc/EJB3.html'
  - 'https://docs.oracle.com/javaee/1.4/tutorial/doc/EJB4.html'
  - 'https://docs.oracle.com/javaee/7/tutorial/ejb-gettingstarted001.htm'
  - 'https://jcp.org/en/jsr/detail?id=220'
  - 'https://jakarta.ee/specifications/enterprise-beans/'
  - 'https://jakarta.ee/specifications/enterprise-beans/4.0/'
  - 'https://jakarta.ee/specifications/enterprise-beans/4.0/jakarta-enterprise-beans-spec-core-4.0.html'
  - 'https://spring.io/blog/2004/03/24/spring-framework-1-0-final-released/'
  - 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative.html'
  - 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html'
  - 'https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-6.0-Release-Notes'
---
# 개요

기업용 서버는 업무 규칙만 실행하지 않는다. 트랜잭션을 열고 닫고, 사용자의 권한을 확인하고, 데이터베이스 연결을 관리해야 한다. 여러 요청이 동시에 들어와도 데이터가 망가지지 않게 해야 한다.

EJB(Enterprise JavaBeans)는 트랜잭션과 보안 같은 공통 기능을 애플리케이션 서버가 맡도록 만든 Java 표준이다. 해결하려던 문제는 타당했지만, EJB 2.x에서는 업무 코드가 규격과 실행 환경에 강하게 묶였다. 작은 기능 하나에도 여러 인터페이스와 설정 파일이 필요했다.

Spring은 컨테이너가 공통 기능을 제공한다는 생각은 유지했다. 대신 업무 객체를 평범한 Java 객체로 두고, 의존성 주입과 AOP 프록시로 필요한 기능을 연결했다.

이 글은 Spring을 처음 배우거나 오래된 EJB 시스템을 이해해야 하는 개발자를 대상으로 다음 내용을 다룬다.

1. EJB가 해결하려던 문제
2. EJB 2.x 코드가 복잡했던 이유
3. Spring의 POJO, 의존성 주입, AOP
4. EJB 3.x 이후 달라진 점
5. EJB와 Spring의 트랜잭션 규칙
6. 기존 EJB 코드를 옮길 때 확인할 항목

예제의 기준 버전은 Spring Boot 4.0.10, Spring Framework 7.0.11, Java 21, Kotlin 2.2.21이다. Jakarta Enterprise Beans는 안정 명세인 4.0을 기준으로 설명한다. EJB 2.x 코드는 역사적 구조를 보여 주기 위한 예제다.

# EJB는 어떤 문제를 해결하려 했는가

은행의 계좌 이체를 생각해 보자. 출금과 입금은 모두 성공하거나 모두 취소되어야 한다. 관리자만 실행할 수 있는 기능에는 권한 검사도 필요하다. 수천 개의 요청이 동시에 들어오면 데이터베이스 연결과 스레드도 제한된 범위에서 관리해야 한다.

| 공통 기능 | 해결해야 하는 문제 |
|---|---|
| 트랜잭션 | 출금과 입금을 하나의 작업으로 묶는다. |
| 보안 | 인증된 사용자와 필요한 권한을 확인한다. |
| 원격 호출 | 다른 서버의 기능을 호출한다. |
| 동시성 관리 | 여러 요청이 같은 상태를 안전하게 사용하도록 한다. |
| 자원 관리 | 데이터베이스 연결과 스레드를 효율적으로 사용한다. |

EJB는 이 기능을 애플리케이션 서버의 EJB 컨테이너가 제공하도록 표준화했다. 개발자는 업무 로직을 엔터프라이즈 빈에 작성한다. 컨테이너는 빈을 만들고 호출을 가로채 트랜잭션과 보안을 적용한다.

![EJB 컨테이너와 Spring 컨테이너가 업무 객체 앞에서 공통 기능을 적용하지만 객체가 규격에 결합되는 정도는 다른 구조](/tech-blog/resources/images/spring-ecosystem/redraw/0150-01.svg)

EJB와 Spring 모두 컨테이너를 사용한다. 그렇다면 두 기술은 무엇이 다를까. 가장 큰 차이는 업무 객체가 컨테이너의 규격에 얼마나 묶이는가다.

## EJB의 주요 빈

현재 Jakarta Enterprise Beans에는 업무 로직을 실행하는 세션 빈과 메시지를 받는 메시지 드리븐 빈이 있다.

| 종류 | 역할 |
|---|---|
| Stateless Session Bean | 요청 사이의 상태를 저장하지 않는 업무 로직 |
| Stateful Session Bean | 특정 클라이언트의 상태를 요청 사이에 유지 |
| Singleton Session Bean | 애플리케이션에 하나만 존재하는 공유 객체 |
| Message-Driven Bean | 메시지가 도착했을 때 비동기로 처리 |

과거에는 데이터베이스 행을 객체로 나타내는 엔티티 빈도 있었다. EJB 3.0부터 JPA가 데이터 저장 역할을 맡았고, 엔티티 빈은 Jakarta EE 10에서 제거됐다.

# EJB 2.x는 왜 복잡했는가

EJB 2.x에서 원격으로 호출할 수 있는 환율 변환기를 만든다고 가정해 보자. 업무 기능은 달러를 엔으로 바꾸는 메서드 하나다. 하지만 클라이언트가 이 메서드를 호출하려면 여러 구성 요소가 필요하다.

## 원격 인터페이스

클라이언트가 호출할 업무 메서드를 선언한다. 원격 호출이므로 `EJBObject`를 상속하고 `RemoteException`을 선언해야 한다.

```java
import java.math.BigDecimal;
import java.rmi.RemoteException;
import javax.ejb.EJBObject;

public interface Converter extends EJBObject {
    BigDecimal dollarToYen(BigDecimal dollars) throws RemoteException;
}
```

## 홈 인터페이스

클라이언트는 빈을 직접 만들 수 없다. 홈 인터페이스에 빈 객체를 요청해야 한다.

```java
import java.rmi.RemoteException;
import javax.ejb.CreateException;
import javax.ejb.EJBHome;

public interface ConverterHome extends EJBHome {
    Converter create() throws RemoteException, CreateException;
}
```

## 빈 클래스

실제 계산을 수행하는 클래스다. 업무와 무관한 생명주기 메서드도 `SessionBean` 규격에 맞추기 위해 구현해야 한다.

```java
import java.math.BigDecimal;
import java.math.RoundingMode;
import javax.ejb.SessionBean;
import javax.ejb.SessionContext;

public class ConverterBean implements SessionBean {
    private static final BigDecimal YEN_RATE = new BigDecimal("121.6");

    public BigDecimal dollarToYen(BigDecimal dollars) {
        return dollars.multiply(YEN_RATE).setScale(2, RoundingMode.UP);
    }

    public void ejbCreate() {}
    public void ejbRemove() {}
    public void ejbActivate() {}
    public void ejbPassivate() {}
    public void setSessionContext(SessionContext context) {}
}
```

## 배포 서술자

EJB 컨테이너가 빈의 종류와 구현 클래스를 알 수 있도록 `ejb-jar.xml`에 설정한다.

```xml
<ejb-jar>
  <enterprise-beans>
    <session>
      <ejb-name>ConverterBean</ejb-name>
      <home>ConverterHome</home>
      <remote>Converter</remote>
      <ejb-class>ConverterBean</ejb-class>
      <session-type>Stateless</session-type>
      <transaction-type>Container</transaction-type>
    </session>
  </enterprise-beans>
</ejb-jar>
```

## 클라이언트 코드

클라이언트는 JNDI에서 홈 객체를 찾고, 원격 객체로 변환한 뒤 빈을 요청한다.

```java
Context initial = new InitialContext();
Context environment = (Context) initial.lookup("java:comp/env");
Object reference = environment.lookup("ejb/SimpleConverter");

ConverterHome home = (ConverterHome) PortableRemoteObject.narrow(
    reference,
    ConverterHome.class
);
Converter converter = home.create();

BigDecimal result = converter.dollarToYen(new BigDecimal("100.00"));
```

JNDI는 이름으로 서버 자원을 찾는 표준 API다. `PortableRemoteObject.narrow`는 원격 객체 참조를 필요한 타입으로 변환한다.

기능 하나를 호출하는 데 원격 인터페이스, 홈 인터페이스, 빈 클래스, XML 설정, 조회 코드가 필요하다. 업무 코드가 EJB API를 직접 구현하므로 컨테이너 없이 객체를 만들고 테스트하기도 어렵다.

| 부담 | 코드에서 보이는 부분 | 영향 |
|---|---|---|
| 많은 구성 요소 | 원격 인터페이스, 홈 인터페이스, XML | 변경할 파일이 늘어난다. |
| 규격 인터페이스 | `EJBObject`, `EJBHome`, `SessionBean` | 업무 코드가 EJB에 결합된다. |
| 생명주기 콜백 | `ejbActivate`, `ejbPassivate` | 빈 메서드도 규격 때문에 작성한다. |
| 원격 예외 | `RemoteException` | 호출하는 모든 코드가 예외를 처리한다. |
| 직접 조회 | JNDI `lookup`, `narrow`, `create` | 객체를 찾는 코드가 업무 코드에 섞인다. |
| 컨테이너 의존 테스트 | 애플리케이션 서버에 배포 | 작은 로직도 빠르게 확인하기 어렵다. |

EJB 3.0을 정의한 JSR 220도 EJB 2.x의 복잡성을 줄이는 것을 주요 목표로 삼았다. 구현 인터페이스와 콜백 메서드를 줄이고, 배포 서술자를 선택 사항으로 만들고, POJO에 가까운 프로그래밍 모델을 도입했다.

# Spring은 무엇을 다르게 했는가

Spring Framework 1.0은 2004년 3월 24일 공개됐다. 당시 공식 발표는 경량 컨테이너, 생성자와 세터 기반 의존성 주입, AOP, 선언적 트랜잭션을 주요 기능으로 소개했다.

Spring의 접근은 POJO, 의존성 주입, AOP 세 가지로 요약할 수 있다.

## 업무 객체를 POJO로 둔다

POJO(Plain Old Java Object)는 특정 프레임워크의 클래스나 인터페이스에 묶이지 않은 평범한 객체다.

```java
public class ConverterService {
    private static final BigDecimal YEN_RATE = new BigDecimal("121.6");

    public BigDecimal dollarToYen(BigDecimal dollars) {
        return dollars.multiply(YEN_RATE).setScale(2, RoundingMode.UP);
    }
}
```

이 클래스는 Spring 인터페이스를 구현하지 않는다. 컨테이너가 없어도 `new ConverterService()`로 만들 수 있다.

## 필요한 객체를 주입받는다

EJB 2.x 클라이언트는 필요한 객체를 JNDI에서 직접 찾았다. Spring 객체는 생성자에 필요한 의존성을 선언한다. 컨테이너가 객체를 만들고 연결한다.

```java
@RestController
public class ConvertController {
    private final ConverterService converterService;

    public ConvertController(ConverterService converterService) {
        this.converterService = converterService;
    }

    @GetMapping("/convert")
    public BigDecimal convert() {
        return converterService.dollarToYen(new BigDecimal("100.00"));
    }
}
```

사용하는 쪽은 객체를 찾는 위치와 방법을 알 필요가 없다. 테스트에서는 같은 생성자에 가짜 구현을 전달할 수 있다.

## AOP 프록시가 공통 기능을 적용한다

Spring은 트랜잭션과 보안 같은 공통 기능을 업무 코드에 직접 넣지 않는다. Spring 컨테이너가 업무 객체 앞에 프록시를 만들고 메서드 호출을 가로챈다.

```text
호출자
  → Spring 프록시
      1. 트랜잭션 시작
      2. 실제 서비스 메서드 호출
      3. 성공하면 커밋, 실패하면 규칙에 따라 롤백
  → 실제 서비스 객체
```

EJB 컨테이너도 호출을 가로채 트랜잭션을 적용한다. Spring이 달랐던 점은 트랜잭션과 보안 같은 기능을 특정 서버 규격에 묶이지 않은 POJO에도 적용했다는 것이다.

![EJB 2.x의 JNDI 조회와 원격 객체 경로를 Spring의 생성자 주입과 프록시 경로로 비교한 그림](/tech-blog/resources/images/spring-ecosystem/redraw/0150-02.svg)

# EJB 3.x도 가벼워졌다

EJB 3.0은 애노테이션과 의존성 주입을 도입했다. EJB 3.1부터는 같은 애플리케이션 안에서 업무 인터페이스 없이 빈의 public 메서드를 호출하는 인터페이스 없는 뷰도 사용할 수 있다.

```java
import jakarta.ejb.Stateless;

@Stateless
public class ConverterBean {
    private static final BigDecimal YEN_RATE = new BigDecimal("121.6");

    public BigDecimal dollarToYen(BigDecimal dollars) {
        return dollars.multiply(YEN_RATE).setScale(2, RoundingMode.UP);
    }
}
```

사용하는 쪽에서는 `@EJB`로 주입받는다.

```java
@WebServlet("/convert")
public class ConvertServlet extends HttpServlet {
    @EJB
    private ConverterBean converter;

    @Override
    protected void doGet(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {
        response.getWriter().println(
            converter.dollarToYen(new BigDecimal("100.00"))
        );
    }
}
```

EJB 2.x에 비하면 코드가 크게 단순해졌다.

| 항목 | EJB 2.x | EJB 3.x 이후 | Spring |
|---|---|---|---|
| 업무 클래스 | `SessionBean` 구현 | POJO에 `@Stateless` | POJO에 `@Service` |
| 객체 연결 | JNDI 조회 | `@EJB` 주입 | 생성자 주입 |
| XML 배포 서술자 | 필수 | 대부분 선택 | Java 설정과 애노테이션 |
| 실행 환경 | 애플리케이션 서버 | Jakarta EE 서버 | 일반 JVM과 내장 서버 |
| 공통 기능 | EJB 컨테이너 | EJB 컨테이너 | Spring 프록시와 컨테이너 |

오늘날 EJB는 Jakarta Enterprise Beans라는 이름으로 이어진다. EJB는 Jakarta EE 표준이고 WildFly, Payara, Open Liberty 같은 호환 서버가 컨테이너를 제공한다. Spring은 애플리케이션이 Spring 컨테이너를 포함해 실행되는 프레임워크다.

두 기술이 겉으로 비슷해졌어도 운영 모델은 다르다. EJB를 Spring으로 옮길 때 애노테이션 이름만 바꾸면 안 되는 이유다.

# 같은 기능을 Spring으로 구현한다

Spring Boot로 환율 변환 API를 만들어 보자. 서비스는 Spring에 직접 의존하지 않는 계산 로직을 가진다.

## Java

```java
package com.example.converter;

import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Service;

@Service
public class ConverterService {
    private static final BigDecimal YEN_RATE = new BigDecimal("121.6");

    public BigDecimal dollarToYen(BigDecimal dollars) {
        return dollars.multiply(YEN_RATE).setScale(2, RoundingMode.UP);
    }
}
```

```java
package com.example.converter;

import java.math.BigDecimal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ConvertController {
    private final ConverterService converterService;

    public ConvertController(ConverterService converterService) {
        this.converterService = converterService;
    }

    @GetMapping("/convert")
    public BigDecimal convert() {
        return converterService.dollarToYen(new BigDecimal("100.00"));
    }
}
```

## Kotlin

```kotlin
package com.example.converter

import java.math.BigDecimal
import java.math.RoundingMode
import org.springframework.stereotype.Service

@Service
class ConverterService {
    fun dollarToYen(dollars: BigDecimal): BigDecimal =
        dollars.multiply(YEN_RATE).setScale(2, RoundingMode.UP)

    companion object {
        private val YEN_RATE = BigDecimal("121.6")
    }
}
```

```kotlin
package com.example.converter

import java.math.BigDecimal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

@RestController
class ConvertController(
    private val converterService: ConverterService,
) {
    @GetMapping("/convert")
    fun convert(): BigDecimal =
        converterService.dollarToYen(BigDecimal("100.00"))
}
```

애플리케이션을 실행하고 API를 호출한다.

```bash
curl -s http://localhost:8080/convert
```

```text
12160.00
```

결과는 EJB 예제와 같다. 달라진 것은 업무 객체를 만들고 연결하고 실행하는 방법이다.

# 트랜잭션 규칙은 비슷하지만 표현이 다르다

EJB와 Spring은 선언적 트랜잭션을 제공한다. 메서드에 필요한 정책을 선언하면 컨테이너나 프록시가 트랜잭션을 시작하고 끝낸다.

## 전파 속성 비교

트랜잭션 전파는 이미 트랜잭션이 진행 중일 때 다른 트랜잭션 메서드를 호출하는 규칙이다.

| EJB `TransactionAttributeType` | Spring `Propagation` | 동작 |
|---|---|---|
| `REQUIRED` | `REQUIRED` | 기존 트랜잭션에 참여하고, 없으면 새로 시작한다. |
| `REQUIRES_NEW` | `REQUIRES_NEW` | 항상 새 트랜잭션을 시작한다. |
| `MANDATORY` | `MANDATORY` | 기존 트랜잭션이 없으면 실패한다. |
| `SUPPORTS` | `SUPPORTS` | 있으면 참여하고, 없으면 트랜잭션 없이 실행한다. |
| `NOT_SUPPORTED` | `NOT_SUPPORTED` | 트랜잭션 없이 실행한다. |
| `NEVER` | `NEVER` | 기존 트랜잭션이 있으면 실패한다. |
| 없음 | `NESTED` | 저장점을 사용해 내부 작업을 부분 롤백한다. |

두 기술의 기본 전파 방식은 `REQUIRED`다.

## 기본 롤백 규칙

| 예외 | EJB | Spring |
|---|---|---|
| 시스템 예외 또는 `RuntimeException` | 기본 롤백 | 기본 롤백 |
| 애플리케이션 예외 또는 체크 예외 | 기본 설정에서 커밋 가능 | 기본 설정에서 커밋 |
| 체크 예외도 롤백할 때 | `@ApplicationException(rollback = true)` | `@Transactional(rollbackFor = ...)` |

Spring은 기본 설정에서 `RuntimeException`과 `Error`가 발생하면 롤백한다. 체크 예외는 기본 롤백 대상이 아니다. Spring 공식 문서에 명시된 규칙이다.

다음 예외는 `Exception`을 직접 상속하므로 체크 예외다.

```java
public class InsufficientBalanceException extends Exception {
}
```

Spring에서 이 예외가 발생했을 때 롤백하려면 규칙을 명시한다.

```java
@Service
public class TransferService {
    private final AccountRepository accounts;

    public TransferService(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @Transactional(rollbackFor = InsufficientBalanceException.class)
    public void transfer(long fromId, long toId, long amount)
        throws InsufficientBalanceException {

        Account from = accounts.findById(fromId).orElseThrow();
        from.withdraw(amount);

        if (from.getBalance() < 0) {
            throw new InsufficientBalanceException();
        }

        Account to = accounts.findById(toId).orElseThrow();
        to.deposit(amount);
    }
}
```

같은 의미를 EJB에서는 예외 클래스에 선언한다.

```java
@ApplicationException(rollback = true)
public class InsufficientBalanceException extends Exception {
}
```

![런타임 예외와 체크 예외에 따른 EJB와 Spring의 기본 롤백 동작과 명시적 설정을 비교한 그림](/tech-blog/resources/images/spring-ecosystem/redraw/0150-03.svg)

Kotlin에는 컴파일러가 강제하는 체크 예외 문법이 없다. 그러나 Spring의 롤백 판단은 예외가 `RuntimeException`의 하위 타입인지로 결정한다. Kotlin에서 `Exception`을 직접 상속한 업무 예외도 기본으로 롤백되지 않는다.

```kotlin
class InsufficientBalanceException : Exception()

@Transactional(rollbackFor = [InsufficientBalanceException::class])
fun transfer(fromId: Long, toId: Long, amount: Long) {
    // 계좌 이체
}
```

팀 규칙으로 정할 것이 있다. 업무 예외를 `RuntimeException`의 하위 타입으로 통일할지, 체크 예외마다 `rollbackFor`를 선언할지다.

# POJO는 테스트 방법을 바꿨다

EJB 2.x에서 클라이언트는 홈과 원격 객체를 통해 빈을 호출했다. 컨테이너가 만든 객체가 필요했으므로 작은 계산도 서버에 배포해 확인하는 경우가 많았다.

Spring 서비스의 계산 로직은 일반 객체로 바로 테스트할 수 있다.

## Java 테스트

```java
class ConverterServiceTest {
    @Test
    void 백_달러를_엔으로_변환한다() {
        ConverterService service = new ConverterService();

        BigDecimal result =
            service.dollarToYen(new BigDecimal("100.00"));

        assertEquals(new BigDecimal("12160.00"), result);
    }
}
```

## Kotlin 테스트

```kotlin
class ConverterServiceTest {
    @Test
    fun `100달러를 엔으로 변환한다`() {
        val service = ConverterService()

        val result = service.dollarToYen(BigDecimal("100.00"))

        assertEquals(BigDecimal("12160.00"), result)
    }
}
```

이 테스트는 Spring 컨테이너와 웹 서버를 실행하지 않는다. 트랜잭션 프록시나 실제 의존성 주입까지 확인할 때만 Spring 컨테이너를 사용하는 통합 테스트를 작성한다.

`BigDecimal.equals`는 값과 소수 자릿수를 함께 비교한다. `12160.00`과 `12160.0`은 같은 숫자로 보여도 `equals` 결과는 다르므로 예상값의 자릿수를 맞춰야 한다.

# 오래된 EJB를 Spring으로 옮길 때 확인할 것

EJB 애노테이션을 비슷한 Spring 애노테이션으로 바꾸는 것만으로 마이그레이션이 끝나지 않는다. 기존 컨테이너가 제공하던 동작을 먼저 찾아야 한다.

| EJB 기능 | Spring에서 검토할 기능 | 반드시 확인할 점 |
|---|---|---|
| `@Stateless` | 기본 싱글톤 `@Service` | 서비스 필드에 요청별 상태가 있는지 확인한다. |
| `@Stateful` | 세션 범위 또는 외부 저장소 | 서버가 여러 대일 때 상태를 공유할 방법을 정한다. |
| EJB `@Singleton` | 기본 싱글톤 빈 | EJB 컨테이너의 동시 접근 잠금이 사라진다. |
| `@EJB` | 생성자 주입 | 필드 주입을 생성자 주입으로 바꾼다. |
| JNDI 조회 | 의존성 주입 또는 `JndiObjectFactoryBean` | 외부 자원의 이름과 생명주기를 확인한다. |
| `@TransactionAttribute` | `@Transactional` | 전파 방식과 롤백 예외를 다시 확인한다. |
| `@ApplicationException` | `rollbackFor` | 체크 예외 롤백 규칙을 빠뜨리지 않는다. |
| `@Schedule` | `@Scheduled` 또는 외부 스케줄러 | 영속 타이머와 재시작 후 보정 동작이 사라질 수 있다. |
| `@Asynchronous` | `@Async` | 실행기와 스레드 풀 크기를 직접 정한다. |
| Message-Driven Bean | `@JmsListener`, `@KafkaListener` | 재시도, 중복 처리, 트랜잭션 경계를 확인한다. |
| `@Remote` | HTTP API 또는 메시지 | 네트워크 실패와 재시도 정책을 다시 설계한다. |

Spring Framework 6.0에서는 전용 EJB 접근 기능과 오래된 RPC 방식의 원격 호출 지원이 제거됐다. 기존 EJB를 꼭 조회해야 한다면 공식 안내를 따른다. JNDI를 `JndiObjectFactoryBean`이나 `<jee:jndi-lookup>`으로 직접 사용하라는 안내다.

## 자주 생기는 실수

### 예외가 발생했는데 일부 데이터가 저장된다

EJB의 `@ApplicationException(rollback = true)`를 옮길 때 Spring의 `rollbackFor`를 빠뜨린 경우가 많다. 예외 타입과 트랜잭션 로그를 함께 확인한다.

### 예약 작업이 서버 재시작 뒤 사라진다

EJB의 영속 타이머는 만료된 일정을 서버 재시작 뒤 다시 호출할 수 있다. 기본 Spring `@Scheduled`는 메모리 기반 실행이다. 반드시 실행해야 하는 작업이라면 실행 기록을 데이터베이스에 남기거나 영속 스케줄러를 사용한다.

### 싱글톤 빈의 필드 값이 요청 사이에서 섞인다

EJB Stateless 빈은 컨테이너가 여러 인스턴스를 풀로 관리할 수 있다. Spring 빈은 기본으로 하나다. 요청마다 달라지는 값을 서비스의 인스턴스 필드에 저장하면 안 된다.

### `javax` 패키지가 컴파일되지 않는다

Jakarta EE 9부터 주요 패키지 이름이 `javax.*`에서 `jakarta.*`로 바뀌었다. Spring Boot 3 이상으로 옮길 때도 서블릿, JPA, 검증, 애노테이션 관련 import를 `jakarta.*`로 변경해야 한다.

# 버전 흐름

| 시기 | EJB와 Jakarta EE | Spring |
|---|---|---|
| 2001 | EJB 2.0: 메시지 드리븐 빈과 로컬 인터페이스 |  |
| 2004 | EJB 2.1 시기 | Spring Framework 1.0 공개 |
| 2006 | EJB 3.0: 애노테이션, 주입, JPA 도입 | POJO와 AOP 기반 개발 확산 |
| 2009 | EJB 3.1: 싱글톤, 비동기 호출, 인터페이스 없는 뷰 |  |
| 2020 | Jakarta Enterprise Beans 4.0, `jakarta.*` 전환 |  |
| 2022 |  | Spring Framework 6.0, Jakarta 기준 전환과 전용 EJB 접근 제거 |
| 2025 | Jakarta EE 11에서도 Enterprise Beans 4.0 사용 |  |

Jakarta 공식 명세 목록에는 Enterprise Beans 4.1이 Jakarta EE 12 대상의 개발 중 버전으로 표시되어 있다. 새 프로젝트의 기준 버전은 실제 사용하는 Jakarta EE 호환 서버가 지원하는 명세를 확인해야 한다.

# 학습 점검

<details>
<summary>1. EJB 2.x 빈에 업무와 관계없는 생명주기 메서드가 있었던 이유는 무엇인가?</summary>

빈 클래스가 `SessionBean` 인터페이스를 구현해야 했기 때문이다. 인터페이스가 선언한 콜백 메서드를 업무에서 사용하지 않아도 구현해야 했다.
</details>

<details>
<summary>2. Spring이 일반 객체에 트랜잭션을 적용하는 방법은 무엇인가?</summary>

Spring 컨테이너가 실제 객체 앞에 프록시를 만들고 메서드 호출을 가로챈다. 프록시가 호출 전후에 트랜잭션 시작, 커밋, 롤백을 수행한다.
</details>

<details>
<summary>3. Spring의 트랜잭션 메서드에서 체크 예외가 발생하면 기본으로 롤백되는가?</summary>

아니다. 기본 설정에서는 커밋될 수 있다. 롤백하려면 `rollbackFor`를 지정하거나 예외를 `RuntimeException`의 하위 타입으로 설계한다.
</details>

<details>
<summary>4. EJB `@Singleton`을 Spring 싱글톤 빈으로 바꿀 때 무엇을 확인해야 하는가?</summary>

EJB 컨테이너가 제공하던 동시 접근 잠금을 확인해야 한다. Spring 싱글톤 빈의 가변 상태는 애플리케이션이 직접 안전하게 관리해야 한다.
</details>

# 정리

- EJB는 트랜잭션, 보안, 원격 호출 같은 공통 기능을 컨테이너가 맡도록 만든 기업용 Java 표준이다.
- EJB 2.x는 업무 객체가 규격 인터페이스와 애플리케이션 서버에 강하게 결합되어 코드와 테스트가 복잡했다.
- Spring은 업무 로직을 POJO로 두고 의존성 주입과 AOP 프록시로 공통 기능을 연결했다.
- EJB 3.x도 애노테이션, 의존성 주입, 인터페이스 없는 뷰를 도입하며 크게 단순해졌다.
- EJB와 Spring의 트랜잭션 전파 이름과 기본 롤백 규칙은 비슷하지만 설정 위치와 실행 환경은 다르다.
- 마이그레이션에서는 애노테이션보다 EJB 컨테이너가 제공하던 동시성, 타이머, 원격 호출, 롤백 동작을 먼저 확인해야 한다.

# 용어 정리

- **EJB**: Enterprise JavaBeans의 약자다. 기업용 업무 부품과 이를 실행하는 컨테이너의 동작을 정의한 표준이다.
- **Jakarta Enterprise Beans**: EJB의 현재 이름이다. Jakarta EE 명세에 포함된다.
- **애플리케이션 서버**: EJB 컨테이너, 트랜잭션, 보안 등 Jakarta EE 실행 환경을 제공하는 서버다.
- **POJO**: 특정 프레임워크의 클래스나 인터페이스에 묶이지 않은 평범한 Java 객체다.
- **JNDI**: 이름으로 서버에 등록된 객체나 자원을 찾는 Java 표준 API다.
- **의존성 주입**: 객체가 필요한 협력 객체를 직접 찾지 않고 외부에서 전달받는 방식이다.
- **AOP**: 트랜잭션이나 로그 같은 공통 기능을 핵심 코드 밖에서 적용하는 방법이다.
- **프록시**: 실제 객체 대신 호출을 받은 뒤 앞뒤에 추가 기능을 적용하는 대리 객체다.
- **선언적 트랜잭션**: 트랜잭션 시작과 끝을 직접 작성하지 않고 애노테이션이나 설정으로 정책을 선언하는 방식이다.
- **전파**: 기존 트랜잭션이 있을 때 참여할지 새로 만들지 결정하는 규칙이다.

# 참고 자료

- [The J2EE 1.4 Tutorial: Creating the Enterprise Bean](https://docs.oracle.com/javaee/1.4/tutorial/doc/EJB3.html) — Oracle 공식 튜토리얼
- [The J2EE 1.4 Tutorial: Creating the Application Client](https://docs.oracle.com/javaee/1.4/tutorial/doc/EJB4.html) — Oracle 공식 튜토리얼
- [The Java EE 7 Tutorial: Creating the Enterprise Bean](https://docs.oracle.com/javaee/7/tutorial/ejb-gettingstarted001.htm) — Oracle 공식 튜토리얼
- [JSR 220: Enterprise JavaBeans 3.0](https://jcp.org/en/jsr/detail?id=220) — Java 표준 문서
- [Jakarta Enterprise Beans 명세 목록](https://jakarta.ee/specifications/enterprise-beans/) — 공식 명세
- [Jakarta Enterprise Beans 4.0](https://jakarta.ee/specifications/enterprise-beans/4.0/) — 공식 명세
- [Jakarta Enterprise Beans 4.0 Core Features](https://jakarta.ee/specifications/enterprise-beans/4.0/jakarta-enterprise-beans-spec-core-4.0.html) — 공식 명세
- [Spring Framework 1.0 Final Released](https://spring.io/blog/2004/03/24/spring-framework-1-0-final-released/) — Spring 공식 발표
- [Declarative Transaction Management](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative.html) — Spring 공식 문서
- [Rolling Back a Declarative Transaction](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html) — Spring 공식 문서
- [Spring Framework 6.0 Release Notes](https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-6.0-Release-Notes) — 공식 릴리스 문서
